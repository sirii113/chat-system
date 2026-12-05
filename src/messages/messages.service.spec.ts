import { Test, TestingModule } from '@nestjs/testing';
import { MessagesService } from './messages.service';
import { getRepositoryToken } from '@nestjs/typeorm';

import { Message } from './entities/message.entity';
import { Chat } from '../chat/entities/chat.entity';
import { ChatParticipant } from '../chat/entities/chat-participant.entity';
import { RedisService } from '../redis/redis.service';


describe('MessagesService', () => {

  let service: MessagesService;


  const messageRepo = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn().mockResolvedValue({
      id: 1,
      content: 'Hello',
    }),
  };


  const chatRepo = {
    findOneBy: jest.fn(),
  };


  const participantQueryBuilder = {
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    getOne: jest.fn(),
  };

  const participantRepo = {
    findOne: participantQueryBuilder.getOne,
    createQueryBuilder: jest.fn(() => participantQueryBuilder),
  };


  const redisService = {
    set: jest.fn(),
    get: jest.fn(),
    del: jest.fn(),
  };


  beforeEach(async () => {

    const module: TestingModule =
      await Test.createTestingModule({

        providers: [

          MessagesService,

          {
            provide: getRepositoryToken(Message),
            useValue: messageRepo,
          },

          {
            provide: getRepositoryToken(Chat),
            useValue: chatRepo,
          },

          {
            provide: getRepositoryToken(ChatParticipant),
            useValue: participantRepo,
          },

          {
            provide: RedisService,
            useValue: redisService,
          },

        ],

      }).compile();


    service =
      module.get<MessagesService>(MessagesService);

  });



  it('should create message when user is participant', async () => {

    chatRepo.findOneBy.mockResolvedValue({
      id: 1,
      name: 'Private Chat',
    });


    participantRepo.findOne.mockResolvedValue({
      id: 1,
      userId: 1,
      chatId: 1,
    });


    messageRepo.create.mockReturnValue({
      id: 1,
      content: 'Hello',
    });


    messageRepo.save.mockResolvedValue({
      id: 1,
      content: 'Hello',
    });


    const result =
      await service.create(
        {
          chatId: 1,
          content: 'Hello',
        },
        1,
      );


    expect(result.content)
      .toBe('Hello');


    expect(messageRepo.save)
      .toHaveBeenCalled();

  });



  it('should reject non participant user', async () => {

    chatRepo.findOneBy.mockResolvedValue({
      id: 1,
    });


    participantRepo.findOne.mockResolvedValue(null);


    await expect(
      service.create(
        {
          chatId: 1,
          content: 'Hello',
        },
        5,
      ),
    ).rejects.toThrow();


  });



  it('should throw error if chat does not exist', async () => {

    chatRepo.findOneBy.mockResolvedValue(null);


    await expect(
      service.create(
        {
          chatId: 99,
          content: 'Test',
        },
        1,
      ),
    ).rejects.toThrow();


  });


});