import { Server, Socket } from 'socket.io';
export declare class SocketGateway {
    server: Server;
    handleJoin(chatId: number, client: Socket): {
        joined: number;
    };
    handleMessage(data: {
        chatId: number;
        content: string;
    }): {
        success: boolean;
    };
}
