"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const typeorm_1 = require("@nestjs/typeorm");
const app_controller_1 = require("./app.controller");
const app_service_1 = require("./app.service");
const users_module_1 = require("./users/users.module");
const auth_module_1 = require("./auth/auth.module");
const chat_module_1 = require("./chat/chat.module");
const messages_module_1 = require("./messages/messages.module");
const socket_gateway_1 = require("./socket/socket.gateway");
const user_entity_1 = require("./users/entities/user.entity");
const chat_entity_1 = require("./chat/entities/chat.entity");
const message_entity_1 = require("./messages/entities/message.entity");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({
                isGlobal: true,
                envFilePath: '.env',
            }),
            typeorm_1.TypeOrmModule.forRootAsync({
                inject: [config_1.ConfigService],
                useFactory: (config) => {
                    const options = {
                        type: 'postgres',
                        host: config.get('DB_HOST'),
                        port: Number(config.get('DB_PORT')),
                        username: config.get('DB_USERNAME'),
                        password: config.get('DB_PASSWORD'),
                        database: config.get('DB_DATABASE'),
                        entities: [
                            user_entity_1.User,
                            chat_entity_1.Chat,
                            message_entity_1.Message,
                        ],
                        synchronize: true,
                        logging: true,
                    };
                    console.log('DATABASE CONFIG:', {
                        host: options.host,
                        port: options.port,
                        username: options.username,
                        database: options.database,
                    });
                    return options;
                },
            }),
            users_module_1.UsersModule,
            auth_module_1.AuthModule,
            chat_module_1.ChatModule,
            messages_module_1.MessagesModule,
        ],
        controllers: [
            app_controller_1.AppController,
        ],
        providers: [
            app_service_1.AppService,
            socket_gateway_1.SocketGateway,
        ],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map