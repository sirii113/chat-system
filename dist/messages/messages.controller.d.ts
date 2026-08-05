import { MessagesService } from './messages.service';
import { CreateMessageDto } from './dto/create-message.dto/create-message.dto';
export declare class MessagesController {
    private readonly messagesService;
    constructor(messagesService: MessagesService);
    findAll(): Promise<import("./entities/message.entity").Message[]>;
    create(createMessageDto: CreateMessageDto): Promise<import("./entities/message.entity").Message>;
}
