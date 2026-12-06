import { join } from 'path';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';

import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Serve step-by-step Web UI from /public
  app.useStaticAssets(join(__dirname, '..', 'public'));

  // Enable CORS
  app.enableCors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
  });

  // Brute-force protection on auth endpoints
  const authHits = new Map<string, number[]>();
  app.use(['/auth/login', '/auth/forgot-password'], (req: any, res: any, next: any) => {
    if (req.method !== 'POST') return next();
    const key = req.ip || 'local';
    const now = Date.now();
    const recent = (authHits.get(key) || []).filter((t) => now - t < 60_000);
    if (recent.length >= 25) {
      return res.status(429).json({ message: 'Too many authentication attempts. Try again shortly.' });
    }
    recent.push(now);
    authHits.set(key, recent);
    next();
  });

  // Global Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Swagger Configuration
  const config = new DocumentBuilder()
    .setTitle('Chat System API')
    .setDescription(
      'NestJS Chat System with PostgreSQL, Redis and Socket.IO',
    )
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        in: 'header',
      },
      'jwt',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);

  SwaggerModule.setup('api', app, document);

  await app.listen(3000);

  console.log('🚀 Server Started');
  console.log('📘 Swagger: http://localhost:3000/api');
}

bootstrap();