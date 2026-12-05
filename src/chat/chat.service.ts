import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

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

  async findAll(userId?: number) {
    const chats = await this.chatRepository.find({
      relations: ['participants', 'participants.user'],
      order: { id: 'DESC' },
    });

    const sanitized = chats.map((chat) => ({
      id: chat.id,
      name: chat.name,
      isGroup: Boolean(chat.isGroup),
      avatar: chat.avatar || '',
      participants: (chat.participants || []).map((p) => ({
        id: p.id,
        user: p.user
          ? {
              id: p.user.id,
              username: p.user.username,
              email: p.user.email,
              avatar: p.user.avatar || '',
              bio: p.user.bio || '',
            }
          : null,
      })),
    }));

    if (userId) {
      return sanitized.filter((c) =>
        c.participants.some((p) => p.user?.id === userId),
      );
    }
    return sanitized;
  }

  async create(body: {
    name: string;
    user1Id?: number;
    user2Id?: number;
    participantIds?: number[];
    isGroup?: boolean;
    avatar?: string;
  }) {
    const rawIds =
      Array.isArray(body.participantIds) && body.participantIds.length > 0
        ? body.participantIds
        : [body.user1Id, body.user2Id].filter((id): id is number => typeof id === 'number');

    const uniqueIds = [...new Set(rawIds)];
    if (uniqueIds.length < 2) {
      throw new BadRequestException('At least 2 participants are required');
    }

    const users = await this.userRepository.findBy({ id: In(uniqueIds) });
    if (users.length !== uniqueIds.length) {
      throw new NotFoundException('One or more participant users not found');
    }

    const chat = this.chatRepository.create({
      name: body.name,
      isGroup: body.isGroup ?? uniqueIds.length > 2,
      avatar: body.avatar || '',
    });

    const savedChat = await this.chatRepository.save(chat);

    const participants = users.map((user) =>
      this.participantRepository.create({ chat: savedChat, user }),
    );
    await this.participantRepository.save(participants);

    return savedChat;
  }
}
