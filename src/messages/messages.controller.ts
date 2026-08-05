import {
  Body,
  Controller,
  Get,
  Post,
  UseGuards,
} from '@nestjs/common';

import { MessagesService } from './messages.service';
import { CreateMessageDto } from './dto/create-message.dto/create-message.dto';
import { JwtAuthGuard } from '../auth/jwt-auth/jwt-auth.guard';

@Controller('messages')
@UseGuards(JwtAuthGuard)
export class MessagesController {
  constructor(
    private readonly messagesService: MessagesService,
  ) {}

  @Get()
  findAll() {
    return this.messagesService.findAll();
  }

  @Post()
  create(
    @Body() createMessageDto: CreateMessageDto,
  ) {
    return this.messagesService.create(createMessageDto);
  }
}