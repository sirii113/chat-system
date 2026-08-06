import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { ChatModule } from './chat/chat.module';
import { MessagesModule } from './messages/messages.module';
import { RedisModule } from './redis/redis.module';

import { SocketGateway } from './socket/socket.gateway';


@Module({

  imports: [

    TypeOrmModule.forRoot({

      type: 'postgres',

      host: 'localhost',

      port: 5433,

      username: 'postgres',

      password: 'ab1cd2ef',

      database: 'postgres',

      autoLoadEntities: true,

      synchronize: true,

    }),


    UsersModule,

    AuthModule,

    ChatModule,

    MessagesModule,

    RedisModule,

  ],


  providers: [

    SocketGateway,

  ],


})

export class AppModule {}