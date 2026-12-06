import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Optional, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';

import { MessagesService } from '../messages/messages.service';

@WebSocketGateway({
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
  },
})
export class SocketGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private onlineUsers = new Map<number, Set<string>>();

  constructor(
    private readonly messagesService: MessagesService,
    @Optional() private readonly jwtService?: JwtService,
  ) {}

  @WebSocketServer()
  server: Server;

  private getAuthUserId(client: any): number {
    let userId = client.user?.id;
    if (!userId && client.handshake?.auth?.token && this.jwtService) {
      try {
        const payload = this.jwtService.verify(client.handshake.auth.token);
        client.user = payload;
        userId = payload.id;
      } catch {
        throw new UnauthorizedException('Invalid socket token');
      }
    }
    if (!userId) {
      throw new UnauthorizedException('Socket connection must be authenticated with a valid JWT');
    }
    return Number(userId);
  }

  handleConnection(client: any) {
    const token = client.handshake?.auth?.token;
    if (!token || !this.jwtService) {
      return;
    }
    try {
      const payload = this.jwtService.verify(token);
      client.user = payload;
      const uid = Number(payload.id);
      if (!this.onlineUsers.has(uid)) {
        this.onlineUsers.set(uid, new Set());
      }
      this.onlineUsers.get(uid)!.add(client.id);
      this.server?.emit('online-users', Array.from(this.onlineUsers.keys()));
    } catch {
      client.disconnect?.(true);
    }
  }

  handleDisconnect(client: any) {
    const uid = Number(client.user?.id);
    if (uid && this.onlineUsers.has(uid)) {
      const sockets = this.onlineUsers.get(uid)!;
      sockets.delete(client.id);
      if (sockets.size === 0) {
        this.onlineUsers.delete(uid);
      }
      this.server?.emit('online-users', Array.from(this.onlineUsers.keys()));
    }
  }

  @SubscribeMessage('join-chat')
  async handleJoin(@MessageBody() chatId: number, @ConnectedSocket() client: any) {
    const userId = this.getAuthUserId(client);
    const allowed = await this.messagesService.isParticipant(Number(chatId), userId);
    if (!allowed) {
      throw new UnauthorizedException('Not authorized to join this chat room');
    }
    client.join(`chat-${chatId}`);
    return { success: true, chatId };
  }

  @SubscribeMessage('typing')
  handleTyping(
    @MessageBody() data: { chatId: number; username?: string },
    @ConnectedSocket() client: any,
  ) {
    client.to(`chat-${data.chatId}`).emit('user-typing', {
      chatId: data.chatId,
      userId: client.user?.id,
      username: data.username || client.user?.email || 'Someone',
    });
  }

  @SubscribeMessage('stop-typing')
  handleStopTyping(
    @MessageBody() data: { chatId: number },
    @ConnectedSocket() client: any,
  ) {
    client.to(`chat-${data.chatId}`).emit('user-stop-typing', {
      chatId: data.chatId,
      userId: client.user?.id,
    });
  }

  @SubscribeMessage('mark-read')
  async handleMarkRead(
    @MessageBody() data: { chatId: number },
    @ConnectedSocket() client: any,
  ) {
    const userId = this.getAuthUserId(client);
    const res = await this.messagesService.markChatRead(data.chatId, userId);
    if (res.updated > 0) {
      this.server.to(`chat-${data.chatId}`).emit('messages-read', {
        chatId: data.chatId,
        readerId: userId,
      });
    }
    return res;
  }

  @SubscribeMessage('edit-message')
  async handleEditMessage(
    @MessageBody() data: { messageId: number; content: string },
    @ConnectedSocket() client: any,
  ) {
    const userId = this.getAuthUserId(client);
    const updated = await this.messagesService.updateMessage(data.messageId, userId, data.content);
    this.server.to(`chat-${updated.chat?.id}`).emit('message-updated', updated);
    return { success: true, message: updated };
  }

  @SubscribeMessage('delete-message')
  async handleDeleteMessage(
    @MessageBody() data: { messageId: number },
    @ConnectedSocket() client: any,
  ) {
    const userId = this.getAuthUserId(client);
    const res = await this.messagesService.deleteMessage(data.messageId, userId);
    this.server.to(`chat-${res.chatId}`).emit('message-deleted', res);
    return res;
  }

  @SubscribeMessage('send-message')
  async handleMessage(
    @MessageBody()
    data: {
      chatId: number;
      content: string;
      replyToId?: number;
      replyPreview?: string;
      attachmentName?: string;
      attachmentType?: string;
      attachmentData?: string;
    },
    @ConnectedSocket() client: any,
  ) {
    const userId = this.getAuthUserId(client);
    const message = await this.messagesService.create(
      {
        chatId: data.chatId,
        content: data.content,
        replyToId: data.replyToId,
        replyPreview: data.replyPreview,
        attachmentName: data.attachmentName,
        attachmentType: data.attachmentType,
        attachmentData: data.attachmentData,
      },
      userId,
    );

    this.server.to(`chat-${data.chatId}`).emit('new-message', message);

    return {
      success: true,
      message,
    };
  }
}
