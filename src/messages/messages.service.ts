import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Message } from './entities/message.entity';
import { Chat } from '../chat/entities/chat.entity';
import { CreateMessageDto } from './dto/create-message.dto/create-message.dto';

@Injectable()
export class MessagesService {
  constructor(
    @InjectRepository(Message)
    private readonly messageRepository: Repository<Message>,

    @InjectRepository(Chat)
    private readonly chatRepository: Repository<Chat>,
  ) {}

  findAll() {
    return this.messageRepository.find({
      relations: ['chat'],
    });
  }

  async create(createMessageDto: CreateMessageDto) {
    const chat = await this.chatRepository.findOneBy({
      id: createMessageDto.chatId,
    });

    if (!chat) {
      throw new Error('Chat not found');
    }

    const message = this.messageRepository.create({
      content: createMessageDto.content,
      chat,
    });

    return this.messageRepository.save(message);
  }
}