import { Repository } from 'typeorm';
import { Chat } from './entities/chat.entity';
export declare class ChatService {
    private readonly chatRepository;
    constructor(chatRepository: Repository<Chat>);
    findAll(): Promise<Chat[]>;
    create(body: {
        name: string;
    }): Promise<Chat>;
}
