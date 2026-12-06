import {
  Injectable,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Message } from './entities/message.entity';
import { Chat } from '../chat/entities/chat.entity';
import { ChatParticipant } from '../chat/entities/chat-participant.entity';
import { CreateMessageDto } from './dto/create-message.dto/create-message.dto';
import { RedisService } from '../redis/redis.service';
import { User } from '../users/entities/user.entity';


@Injectable()
export class MessagesService {

  constructor(

    @InjectRepository(Message)
    private readonly messageRepository: Repository<Message>,


    @InjectRepository(Chat)
    private readonly chatRepository: Repository<Chat>,


    @InjectRepository(ChatParticipant)
    private readonly participantRepository: Repository<ChatParticipant>,


    private readonly redisService: RedisService,

  ) {}



  async findAll(userId?: number) {
    const messages = await this.messageRepository.find({
      relations: ['chat', 'chat.participants', 'chat.participants.user', 'sender'],
      order: { createdAt: 'ASC' },
    });

    const filtered = userId
      ? messages.filter((m) =>
          (m.chat?.participants || []).some((p) => p.user?.id === userId),
        )
      : messages;

    return filtered.map((message) => {
      if (message.sender) {
        const { password, ...safeSender } = message.sender;
        return { ...message, sender: safeSender };
      }
      return message;
    });
  }





  async create(
    createMessageDto: CreateMessageDto,
    userId: number,
  ) {
    if (!createMessageDto.content || !createMessageDto.content.trim()) {
      throw new BadRequestException('Message content cannot be empty');
    }


    console.log(
      'Creating message for user:',
      userId,
    );



    const chat =
      await this.chatRepository.findOneBy({

        id: createMessageDto.chatId,

      });



    if (!chat) {

      throw new Error(
        'Chat not found',
      );

    }





    const participant =
      await this.participantRepository
        .createQueryBuilder('participant')

        .where(
          'participant.chatId = :chatId',
          {
            chatId: createMessageDto.chatId,
          },
        )

        .andWhere(
          'participant.userId = :userId',
          {
            userId,
          },
        )

        .getOne();



    if (!participant) {

      throw new ForbiddenException(
        'You are not a participant of this chat',
      );

    }




    const message =
      this.messageRepository.create({
        content: createMessageDto.content.trim(),
        replyToId: createMessageDto.replyToId,
        replyPreview: createMessageDto.replyPreview,
        attachmentName: createMessageDto.attachmentName,
        attachmentType: createMessageDto.attachmentType,
        attachmentData: createMessageDto.attachmentData,
        chat,
        sender: { id: userId } as User,
      });





    const savedMessage =
      await this.messageRepository.save(
        message,
      );




    try {

      await this.redisService.set(

        `chat:${chat.id}:lastMessage`,

        savedMessage.content,

      );

    } catch(error) {

      console.log(
        'Redis failed:',
        error.message,
      );

    }





    const finalMessage =
      await this.messageRepository.findOne({

        where: {
          id: savedMessage.id,
        },

        relations: [
          'chat',
          'sender',
        ],

      });




    if (finalMessage?.sender) {

      const {
        password,
        ...safeSender
      } = finalMessage.sender;


      return {

        ...finalMessage,

        sender: safeSender,

      };

    }




    return finalMessage;

  }





  async findByChat(chatId: number, userId?: number) {
    if (userId) {
      const participant = await this.participantRepository
        .createQueryBuilder('participant')
        .where('participant.chatId = :chatId', { chatId })
        .andWhere('participant.userId = :userId', { userId })
        .getOne();
      if (!participant) {
        throw new ForbiddenException('You are not a participant of this chat');
      }
    }
    const messages = await this.messageRepository.find({
      where: { chat: { id: chatId } },
      relations: ['chat', 'sender'],
      order: { createdAt: 'ASC' },
    });
    return messages.map((message) => {
      if (message.sender) {
        const { password, ...safeSender } = message.sender;
        return { ...message, sender: safeSender };
      }
      return message;
    });
  }

  async toggleStar(messageId: number) {
    const message = await this.messageRepository.findOne({ where: { id: messageId } });
    if (!message) return null;
    message.isStarred = !message.isStarred;
    return this.messageRepository.save(message);
  }

  async updateMessage(messageId: number, userId: number, content: string) {
    if (!content || !content.trim()) {
      throw new BadRequestException('Message content cannot be empty');
    }
    const message = await this.messageRepository.findOne({
      where: { id: messageId },
      relations: ['chat', 'sender'],
    });
    if (!message) throw new BadRequestException('Message not found');
    if (message.sender?.id !== userId) {
      throw new ForbiddenException('You can only edit your own messages');
    }
    message.content = content.trim();
    message.isEdited = true;
    const saved = await this.messageRepository.save(message);
    if (saved.sender) {
      const { password, ...safeSender } = saved.sender;
      return { ...saved, sender: safeSender };
    }
    return saved;
  }

  async deleteMessage(messageId: number, userId: number) {
    const message = await this.messageRepository.findOne({
      where: { id: messageId },
      relations: ['chat', 'sender'],
    });
    if (!message) throw new BadRequestException('Message not found');
    if (message.sender?.id !== userId) {
      throw new ForbiddenException('You can only delete your own messages');
    }
    const chatId = message.chat?.id;
    await this.messageRepository.remove(message);
    return { deleted: true, id: messageId, chatId };
  }

  async markChatRead(chatId: number, userId: number) {
    const messages = await this.messageRepository.find({
      where: { chat: { id: chatId }, isRead: false },
      relations: ['sender'],
    });
    const toUpdate = messages.filter((m) => m.sender && m.sender.id !== userId);
    if (toUpdate.length > 0) {
      toUpdate.forEach((m) => (m.isRead = true));
      await this.messageRepository.save(toUpdate);
    }
    return { chatId, updated: toUpdate.length };
  }

  async isParticipant(chatId: number, userId: number): Promise<boolean> {
    const participant = await this.participantRepository
      .createQueryBuilder('participant')
      .where('participant.chatId = :chatId', { chatId })
      .andWhere('participant.userId = :userId', { userId })
      .getOne();
    return Boolean(participant);
  }

  async togglePin(messageId: number, userId: number) {
    const message = await this.messageRepository.findOne({ where: { id: messageId }, relations: ['chat'] });
    if (!message) throw new BadRequestException('Message not found');
    const allowed = await this.isParticipant(message.chat.id, userId);
    if (!allowed) throw new ForbiddenException('Not authorized');
    message.isPinned = !message.isPinned;
    return this.messageRepository.save(message);
  }

  async reactToMessage(messageId: number, userId: number, emoji: string) {
    const message = await this.messageRepository.findOne({ where: { id: messageId }, relations: ['chat'] });
    if (!message) throw new BadRequestException('Message not found');
    const allowed = await this.isParticipant(message.chat.id, userId);
    if (!allowed) throw new ForbiddenException('Not authorized');
    let map: Record<string, number[]> = {};
    try { map = JSON.parse(message.reactions || '{}'); } catch { map = {}; }
    const list = new Set<number>(Array.isArray(map[emoji]) ? map[emoji] : []);
    if (list.has(userId)) list.delete(userId); else list.add(userId);
    if (list.size === 0) delete map[emoji]; else map[emoji] = Array.from(list);
    message.reactions = JSON.stringify(map);
    return this.messageRepository.save(message);
  }

  async getLastMessage(
    chatId: number,
  ) {

    return this.redisService.get(

      `chat:${chatId}:lastMessage`,

    );

  }

}