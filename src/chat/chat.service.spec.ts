import { Test, TestingModule } from '@nestjs/testing';
import { ChatService } from './chat.service';
import { getRepositoryToken } from '@nestjs/typeorm';

import { Chat } from './entities/chat.entity';
import { ChatParticipant } from './entities/chat-participant.entity';
import { User } from '../users/entities/user.entity';

describe('ChatService', () => {
  let service: ChatService;

  beforeEach(async () => {
    const module: TestingModule =
      await Test.createTestingModule({
        providers: [
          ChatService,

          {
            provide: getRepositoryToken(Chat),
            useValue: {},
          },

          {
            provide: getRepositoryToken(ChatParticipant),
            useValue: {},
          },

          {
            provide: getRepositoryToken(User),
            useValue: {},
          },
        ],
      }).compile();

    service = module.get<ChatService>(ChatService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});