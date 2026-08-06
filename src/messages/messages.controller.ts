import {
  Controller,
  Get,
  Post,
  Body,
  Param,
} from '@nestjs/common';

import { MessagesService } from './messages.service';
import { CreateMessageDto } from './dto/create-message.dto/create-message.dto';


@Controller('messages')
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

    return this.messagesService.create(
      createMessageDto,
      1,
    );

  }


  @Get('last/:chatId')
  getLastMessage(
    @Param('chatId') chatId: number,
  ) {

    return this.messagesService.getLastMessage(
      chatId,
    );

  }

}