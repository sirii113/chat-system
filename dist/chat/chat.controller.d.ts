import { ChatService } from './chat.service';
export declare class ChatController {
    private readonly chatService;
    constructor(chatService: ChatService);
    findAll(): Promise<import("./entities/chat.entity").Chat[]>;
    create(body: {
        name: string;
    }): Promise<import("./entities/chat.entity").Chat>;
}
