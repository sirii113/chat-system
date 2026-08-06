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


  @ManyToOne(
    () => Chat,
    (chat) => chat.messages,
    {
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({
    name: 'chatId',
  })
  chat!: Chat;



  @ManyToOne(
    () => User,
    {
      nullable: false,
    },
  )
  @JoinColumn({
    name: 'senderId',
  })
  sender!: User;



  @CreateDateColumn()
  createdAt!: Date;

}