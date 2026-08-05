import { Repository } from 'typeorm';
import { Message } from './entities/message.entity';
import { Chat } from '../chat/entities/chat.entity';
import { CreateMessageDto } from './dto/create-message.dto/create-message.dto';
export declare class MessagesService {
    private readonly messageRepository;
    private readonly chatRepository;
    constructor(messageRepository: Repository<Message>, chatRepository: Repository<Chat>);
    findAll(): Promise<Message[]>;
    create(createMessageDto: CreateMessageDto): Promise<Message>;
}
