import { Body, Controller, Get, Post } from '@nestjs/common';
import { ChatService } from './chat.service';

@Controller('chat')
export class ChatController {
  constructor(
    private readonly chatService: ChatService,
  ) {}

  @Get()
  findAll() {
    return this.chatService.findAll();
  }

  @Post()
  create(
    @Body() body: { name: string },
  ) {
    return this.chatService.create(body);
  }
}