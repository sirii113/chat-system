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

  @Column({ default: false })
  isGroup: boolean;

  @Column({ nullable: true, default: '' })
  avatar?: string;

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