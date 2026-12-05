import {
  Body,
  Controller,
  Get,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';

import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { ChatService } from './chat.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Chat')
@ApiBearerAuth('jwt')
@UseGuards(JwtAuthGuard)
@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get()
  findAll(@Request() req: any) {
    return this.chatService.findAll(req?.user?.id);
  }

  @Post()
  create(
    @Request() req: any,
    @Body()
    body: {
      name: string;
      user1Id?: number;
      user2Id?: number;
      participantIds?: number[];
      isGroup?: boolean;
      avatar?: string;
    },
  ) {
    const participantIds =
      Array.isArray(body.participantIds) && body.participantIds.length > 0
        ? [...new Set([req?.user?.id, ...body.participantIds].filter(Boolean))]
        : undefined;
    return this.chatService.create({ ...body, participantIds });
  }
}
