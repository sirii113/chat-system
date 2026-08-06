import {
  Body,
  Controller,
  Get,
  Post,
  UseGuards,
} from '@nestjs/common';

import {
  ApiBearerAuth,
  ApiTags,
} from '@nestjs/swagger';

import { ChatService } from './chat.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Chat')
@ApiBearerAuth('jwt')
@UseGuards(JwtAuthGuard)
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
    @Body()
    body: {
      name: string;
      user1Id: number;
      user2Id: number;
    },
  ) {
    return this.chatService.create(body);
  }
}