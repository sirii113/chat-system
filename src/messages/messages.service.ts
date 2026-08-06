import {
  Injectable,
  ForbiddenException,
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



  async findAll() {

    const messages =
      await this.messageRepository.find({

        relations: [
          'chat',
          'sender',
        ],

      });


    return messages.map((message) => {

      if (message.sender) {

        const {
          password,
          ...safeSender
        } = message.sender;


        return {
          ...message,
          sender: safeSender,
        };

      }


      return message;

    });

  }





  async create(
    createMessageDto: CreateMessageDto,
    userId: number,
  ) {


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

        content:
          createMessageDto.content,

        chat,

        sender: {
          id: userId,
        } as User,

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





  async getLastMessage(
    chatId: number,
  ) {

    return this.redisService.get(

      `chat:${chatId}:lastMessage`,

    );

  }

}