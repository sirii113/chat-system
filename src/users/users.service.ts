import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';

import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  // Do not expose password
  findAll() {
    return this.userRepository.find({
      select: {
        id: true,
        username: true,
        email: true,
        bio: true,
        avatar: true,
      },
    });
  }

  async create(createUserDto: CreateUserDto) {
    const existingUser = await this.userRepository.findOne({
      where: { email: createUserDto.email },
    });

    if (existingUser) {
      throw new ConflictException('Email already exists');
    }

    const hashedPassword = await bcrypt.hash(createUserDto.password, 10);

    const user = this.userRepository.create({
      username: createUserDto.username,
      email: createUserDto.email,
      password: hashedPassword,
      bio: '',
      avatar: '',
    });

    const savedUser = await this.userRepository.save(user);

    return {
      id: savedUser.id,
      username: savedUser.username,
      email: savedUser.email,
      bio: savedUser.bio || '',
      avatar: savedUser.avatar || '',
    };
  }

  async updateProfile(
    userId: number,
    data: { username?: string; bio?: string; avatar?: string },
  ) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    if (typeof data.username === 'string' && data.username.trim()) {
      user.username = data.username.trim();
    }
    if (typeof data.bio === 'string') {
      user.bio = data.bio.trim();
    }
    if (typeof data.avatar === 'string') {
      user.avatar = data.avatar.trim();
    }

    const saved = await this.userRepository.save(user);
    return {
      id: saved.id,
      username: saved.username,
      email: saved.email,
      bio: saved.bio || '',
      avatar: saved.avatar || '',
    };
  }

  findByEmail(email: string) {
    return this.userRepository.findOne({ where: { email } });
  }
}
