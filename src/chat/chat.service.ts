import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Chat } from './entities/chat.entity';
import { ChatParticipant } from './entities/chat-participant.entity';
import { User } from '../users/entities/user.entity';

@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(Chat)
    private readonly chatRepository: Repository<Chat>,

    @InjectRepository(ChatParticipant)
    private readonly participantRepository: Repository<ChatParticipant>,

    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async findAll() {
    return this.chatRepository.find();
  }

  async create(body: {
    name: string;
    user1Id: number;
    user2Id: number;
  }) {

    // Check which database NestJS is connected to
    const dbCheck = await this.chatRepository.query(
      `SELECT current_database(), current_user, version()`
    );

    console.log('DATABASE CONNECTED:', dbCheck);


    const user1 = await this.userRepository.findOne({
      where: { id: body.user1Id },
    });

    const user2 = await this.userRepository.findOne({
      where: { id: body.user2Id },
    });


    if (!user1 || !user2) {
      throw new Error('User not found');
    }


    // Create chat
    const chat = this.chatRepository.create({
      name: body.name,
    });

    const savedChat = await this.chatRepository.save(chat);


    // Add participants
    const participant1 = this.participantRepository.create({
      chat: savedChat,
      user: user1,
    });

    const participant2 = this.participantRepository.create({
      chat: savedChat,
      user: user2,
    });


    await this.participantRepository.save(participant1);
    await this.participantRepository.save(participant2);


    console.log('CHAT CREATED:', savedChat);
    console.log('PARTICIPANTS SAVED');


    return savedChat;
  }
}