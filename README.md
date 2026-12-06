# PulseChat — Real-Time Chat System (NestJS + PostgreSQL + Socket.IO)

A full-stack, real-time 1-on-1 and group messaging platform built with **NestJS**, **TypeScript**, **TypeORM (PostgreSQL / SQLite fallback)**, **Socket.IO**, **Redis (with in-memory fallback)**, **JWT Authentication**, and **Swagger**.

---

## Features
- **Full-Screen Landing & Single-Screen Auth**: Sign In, Create Account, and Forgot/Reset Password in one unified responsive interface.
- **Line-by-Line Real-Time Messaging**: WhatsApp/Telegram-style continuous chat with date separators, sent/received bubbles, delivery & read receipts (`✓` / `✓✓`), and live typing indicators.
- **Rich Message Actions**: Reply with quote preview, edit & delete own messages, emoji reactions (`👍`, `❤️`), star/unstar, pin/unpin, copy, and image/document attachments.
- **Group Conversations**: Create multi-member group rooms, view participant lists, and collaborate in real time.
- **Online Presence & Security**: JWT-authenticated HTTP & Socket.IO handshake, participant-verified room joining, brute-force rate limiting on auth endpoints, and `bcrypt` password hashing.
- **11-Section Workspace**: Dashboard, Messages (3-panel), Contacts, Groups, Notifications, Starred Messages, Archived Chats, Profile, Settings (Dark/Light theme + Change Password), Help & Support, and Logout.

---

## Tech Stack
- **Backend**: NestJS 11, TypeScript, Express, Passport-JWT, `bcrypt`, `class-validator`
- **Database**: PostgreSQL + TypeORM (`better-sqlite3` fallback when `DB_TYPE=sqlite`)
- **Real-Time & Caching**: Socket.IO (`@nestjs/websockets`), Redis (`@socket.io/redis-adapter` + automatic in-memory fallback)
- **Frontend**: Responsive HTML5 / CSS3 / Vanilla ES6+ served statically from `public/`
- **Docs & Testing**: Swagger (`@nestjs/swagger`), Jest, Supertest

---

## System & Database Architecture

```mermaid
flowchart LR
  Client["Web Client (public/)"] -->|REST + JWT| Nest["NestJS API (port 3000)"]
  Client <-->|Socket.IO + JWT| Gateway["SocketGateway"]
  Nest --> TypeORM["TypeORM"]
  Gateway --> TypeORM
  TypeORM --> PG["PostgreSQL (port 5433)"]
  Nest --> Redis["Redis / In-Memory Fallback"]
```

### Core Entities
- **`User`**: `id`, `username`, `email` (unique), `password` (bcrypt), `bio`, `avatar`
- **`Chat`**: `id`, `name`, `isGroup`, `avatar`
- **`ChatParticipant`**: `id`, `chatId` (FK), `userId` (FK)
- **`Message`**: `id`, `content`, `chatId` (FK), `senderId` (FK), `isStarred`, `isRead`, `isEdited`, `isPinned`, `reactions`, `replyToId`, `replyPreview`, `attachmentName`, `attachmentType`, `attachmentData`, `createdAt`

---

## Setup & Installation (Windows & Cross-Platform)

### 1. Clone & Install
```bash
git clone https://github.com/sirii113/chat-system.git
cd chat-system
npm install
```

### 2. Environment Variables
Copy `.env.example` to `.env` and configure your values:
```bash
copy .env.example .env
```
Key variables:
- `DB_TYPE=postgres` (or `sqlite` for zero-config local file storage)
- `DB_HOST=localhost`, `DB_PORT=5433`, `DB_USERNAME=postgres`, `DB_PASSWORD=...`, `DB_NAME=postgres`
- `JWT_SECRET=your_strong_secret`
- `REDIS_URL=redis://127.0.0.1:6379` (optional; falls back to in-memory if Redis is not running)
- `CORS_ORIGIN=http://localhost:3000`

### 3. Build & Run
```bash
# Development mode
npm run start:dev

# Production build & start
npm run build
npm run start:prod
```
Or double-click `start.bat` on Windows to start the server and open **`http://localhost:3000`** automatically.

- **Web App:** `http://localhost:3000`
- **Swagger API Docs:** `http://localhost:3000/api`

---

## API & Socket.IO Reference

### REST Endpoints
- **Auth**: `POST /auth/login`, `GET /auth/me`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `POST /auth/change-password`
- **Users**: `POST /users` (register), `GET /users` (JWT), `PATCH /users/me` (JWT)
- **Chats**: `GET /chat` (participant-scoped), `POST /chat` (1-on-1 or Group)
- **Messages**: `GET /messages`, `GET /messages/chat/:chatId`, `POST /messages`, `PATCH /messages/:id`, `DELETE /messages/:id`, `PATCH /messages/:id/star`, `PATCH /messages/:id/pin`, `PATCH /messages/:id/react`, `PATCH /messages/chat/:chatId/read`

### Socket.IO Events
- **Client → Server**: `join-chat`, `send-message`, `edit-message`, `delete-message`, `mark-read`, `typing`, `stop-typing`
- **Server → Client**: `new-message`, `message-updated`, `message-deleted`, `messages-read`, `user-typing`, `user-stop-typing`, `online-users`

---

## Testing
```bash
# Unit tests (in-band)
npx jest --runInBand --forceExit

# Production TypeScript build
npm run build
```

---

## Future Enhancements
- Email/SMTP delivery for forgot-password reset tokens.
- Dedicated binary file storage (S3/MinIO) for large media attachments.
- Refresh token rotation with Redis blocklist.
