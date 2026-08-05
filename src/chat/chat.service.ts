import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Chat } from './entities/chat.entity';

@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(Chat)
    private readonly chatRepository: Repository<Chat>,
  ) {}

  findAll() {
    return this.chatRepository.find();
  }

  create(body: { name: string }) {
    const chat = this.chatRepository.create(body);
    return this.chatRepository.save(chat);
  }
}