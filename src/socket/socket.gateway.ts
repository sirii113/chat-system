import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';

import { Server, Socket } from 'socket.io';

import { MessagesService } from '../messages/messages.service';


@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class SocketGateway {

  constructor(
    private readonly messagesService: MessagesService,
  ) {}


  @WebSocketServer()
  server: Server;


  @SubscribeMessage('join-chat')
  handleJoin(
    @MessageBody() chatId: number,
    @ConnectedSocket() client: Socket,
  ) {

    client.join(`chat-${chatId}`);

    console.log(
      `User joined chat-${chatId}`
    );

    return {
      success: true,
      chatId,
    };

  }



  @SubscribeMessage('send-message')
  async handleMessage(

    @MessageBody()
    data: {
      chatId: number;
      content: string;
    },

    @ConnectedSocket()
    client: any,

  ) {


    const userId =
      client.user?.id || 3;



    const message =
      await this.messagesService.create(
        {
          chatId: data.chatId,
          content: data.content,
        },
        userId,
      );


    this.server
      .to(`chat-${data.chatId}`)
      .emit(
        'new-message',
        message,
      );


    return {
      success: true,
      message,
    };

  }

}