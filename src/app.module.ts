import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AppController } from './app.controller';
import { AppService } from './app.service';

import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { ChatModule } from './chat/chat.module';
import { MessagesModule } from './messages/messages.module';

import { SocketGateway } from './socket/socket.gateway';

import { User } from './users/entities/user.entity';
import { Chat } from './chat/entities/chat.entity';
import { Message } from './messages/entities/message.entity';


@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    TypeOrmModule.forRootAsync({
      inject: [ConfigService],

      useFactory: (config: ConfigService) => {
        const options = {
          type: 'postgres' as const,

          host: config.get<string>('DB_HOST'),
          port: Number(config.get<string>('DB_PORT')),
          username: config.get<string>('DB_USERNAME'),
          password: config.get<string>('DB_PASSWORD'),
          database: config.get<string>('DB_DATABASE'),

          entities: [
            User,
            Chat,
            Message,
          ],

          synchronize: true,
          logging: true,
        };

        console.log('DATABASE CONFIG:', {
          host: options.host,
          port: options.port,
          username: options.username,
          database: options.database,
        });

        return options;
      },
    }),

    UsersModule,
    AuthModule,
    ChatModule,
    MessagesModule,
  ],

  controllers: [
    AppController,
  ],

  providers: [
    AppService,
    SocketGateway,
  ],
})
export class AppModule {}