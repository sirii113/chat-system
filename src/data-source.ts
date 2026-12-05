import 'dotenv/config';
import { DataSource } from 'typeorm';
import { User } from './users/entities/user.entity';
import { Chat } from './chat/entities/chat.entity';
import { ChatParticipant } from './chat/entities/chat-participant.entity';
import { Message } from './messages/entities/message.entity';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5433,
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'postgres',
  entities: [User, Chat, ChatParticipant, Message],
  migrations: ['src/migrations/*.ts'],
});
