import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
} from 'typeorm';

import { Message } from '../../messages/entities/message.entity';
import { ChatParticipant } from './chat-participant.entity';

@Entity()
export class Chat {

  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @OneToMany(
    () => Message,
    message => message.chat,
  )
  messages: Message[];

  @OneToMany(
    () => ChatParticipant,
    participant => participant.chat,
  )
  participants: ChatParticipant[];
}