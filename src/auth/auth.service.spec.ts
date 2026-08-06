import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { JwtService } from '@nestjs/jwt';
import { getRepositoryToken } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity';
import * as bcrypt from 'bcrypt';

describe('AuthService', () => {
  let service: AuthService;

  const userRepository = {
    findOne: jest.fn(),
  };

  const jwtService = {
    sign: jest.fn().mockReturnValue('test-jwt-token'),
  };


  beforeEach(async () => {

    const module: TestingModule =
      await Test.createTestingModule({
        providers: [
          AuthService,

          {
            provide: getRepositoryToken(User),
            useValue: userRepository,
          },

          {
            provide: JwtService,
            useValue: jwtService,
          },
        ],
      }).compile();


    service = module.get<AuthService>(AuthService);

  });


  it('should login with correct password', async () => {

    const passwordHash =
      await bcrypt.hash('123456', 10);


    userRepository.findOne.mockResolvedValue({
      id: 1,
      email: 'sri@test.com',
      password: passwordHash,
    });


    const result =
      await service.login({
        email: 'sri@test.com',
        password: '123456',
      });


    expect(result.access_token)
      .toBe('test-jwt-token');

  });



  it('should reject wrong password', async () => {

    const passwordHash =
      await bcrypt.hash('123456', 10);


    userRepository.findOne.mockResolvedValue({
      id: 1,
      email: 'sri@test.com',
      password: passwordHash,
    });


    await expect(
      service.login({
        email:'sri@test.com',
        password:'wrong',
      }),
    ).rejects.toThrow();

  });


});