import { DataSource } from 'typeorm';
import { User } from './users/entities/user.entity';
import { Chat } from './chat/entities/chat.entity';
import { Message } from './messages/entities/message.entity';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: 'localhost',
  port: 5433,
  username: 'postgres',
  password: 'ab1cd2ef',
  database: 'postgres',

  entities: [
    User,
    Chat,
    Message,
  ],

  migrations: [
    'src/migrations/*.ts',
  ],
});