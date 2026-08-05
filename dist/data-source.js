"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppDataSource = void 0;
const typeorm_1 = require("typeorm");
const user_entity_1 = require("./users/entities/user.entity");
const chat_entity_1 = require("./chat/entities/chat.entity");
const message_entity_1 = require("./messages/entities/message.entity");
exports.AppDataSource = new typeorm_1.DataSource({
    type: 'postgres',
    host: 'localhost',
    port: 5433,
    username: 'postgres',
    password: 'ab1cd2ef',
    database: 'postgres',
    entities: [
        user_entity_1.User,
        chat_entity_1.Chat,
        message_entity_1.Message,
    ],
    migrations: [
        'src/migrations/*.ts',
    ],
});
//# sourceMappingURL=data-source.js.map