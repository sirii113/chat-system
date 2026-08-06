import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';

import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';

import { User } from '../users/entities/user.entity';
import { JwtStrategy } from './jwt.strategy';


@Module({

  imports: [

    TypeOrmModule.forFeature([
      User,
    ]),


    PassportModule.register({
      defaultStrategy: 'jwt',
    }),


    JwtModule.register({

      secret: 'secretKey123',

      signOptions: {
        expiresIn: '1d',
      },

    }),

  ],


  controllers: [
    AuthController,
  ],


  providers: [

    AuthService,

    JwtStrategy,

  ],


  exports: [

    AuthService,

    PassportModule,

    JwtModule,

  ],

})

export class AuthModule {}