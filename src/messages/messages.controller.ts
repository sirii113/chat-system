import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';

import { MessagesService } from './messages.service';
import { CreateMessageDto } from './dto/create-message.dto/create-message.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('messages')
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Get()
  findAll(@Request() req: any) {
    return this.messagesService.findAll(req?.user?.id);
  }

  @Get('chat/:chatId')
  findByChat(@Param('chatId') chatId: string, @Request() req: any) {
    return this.messagesService.findByChat(Number(chatId), req?.user?.id);
  }

  @Post()
  create(@Body() createMessageDto: CreateMessageDto, @Request() req: any) {
    return this.messagesService.create(createMessageDto, req.user.id);
  }

  @Patch('chat/:chatId/read')
  markRead(@Param('chatId') chatId: string, @Request() req: any) {
    return this.messagesService.markChatRead(Number(chatId), req.user.id);
  }

  @Patch(':id/star')
  toggleStar(@Param('id') id: string) {
    return this.messagesService.toggleStar(Number(id));
  }

  @Patch(':id/pin')
  togglePin(@Param('id') id: string, @Request() req: any) {
    return this.messagesService.togglePin(Number(id), req.user.id);
  }

  @Patch(':id/react')
  react(
    @Param('id') id: string,
    @Body() body: { emoji: string },
    @Request() req: any,
  ) {
    return this.messagesService.reactToMessage(Number(id), req.user.id, body.emoji);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() body: { content: string },
    @Request() req: any,
  ) {
    return this.messagesService.updateMessage(Number(id), req.user.id, body.content);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Request() req: any) {
    return this.messagesService.deleteMessage(Number(id), req.user.id);
  }

  @Get('last/:chatId')
  getLastMessage(@Param('chatId') chatId: number) {
    return this.messagesService.getLastMessage(chatId);
  }
}
