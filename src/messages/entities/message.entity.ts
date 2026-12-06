import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  JoinColumn,
} from 'typeorm';

import { Chat } from '../../chat/entities/chat.entity';
import { User } from '../../users/entities/user.entity';

@Entity()
export class Message {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  content!: string;

  @Column({ default: false })
  isStarred!: boolean;

  @Column({ default: false })
  isRead!: boolean;

  @Column({ default: false })
  isEdited!: boolean;

  @Column({ default: false })
  isPinned!: boolean;

  @Column({ type: 'text', nullable: true, default: '{}' })
  reactions?: string;

  @Column({ nullable: true })
  replyToId?: number;

  @Column({ nullable: true })
  replyPreview?: string;

  @Column({ nullable: true })
  attachmentName?: string;

  @Column({ nullable: true })
  attachmentType?: string;

  @Column({ type: 'text', nullable: true })
  attachmentData?: string;

  @ManyToOne(() => Chat, (chat) => chat.messages, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'chatId' })
  chat!: Chat;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'senderId' })
  sender!: User;

  @CreateDateColumn()
  createdAt!: Date;
}
