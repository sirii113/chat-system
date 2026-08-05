import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class SocketGateway {
  @WebSocketServer()
  server: Server;

  @SubscribeMessage('join-chat')
  handleJoin(
    @MessageBody() chatId: number,
    @ConnectedSocket() client: Socket,
  ) {
    client.join(`chat-${chatId}`);

    return {
      joined: chatId,
    };
  }

  @SubscribeMessage('send-message')
  handleMessage(
    @MessageBody() data: {
      chatId: number;
      content: string;
    },
  ) {
    this.server.to(`chat-${data.chatId}`).emit('new-message', data);

    return {
      success: true,
    };
  }
}