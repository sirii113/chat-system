import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
} from 'typeorm';

import { User } from '../../users/entities/user.entity';
import { Chat } from './chat.entity';

@Entity()
export class ChatParticipant {

  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User)
  user: User;

  @ManyToOne(() => Chat)
  chat: Chat;
}