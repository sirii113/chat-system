# Real-Time Chat System (NestJS)

A scalable real-time chat backend built with **NestJS**, **TypeScript**, **TypeORM (PostgreSQL)**, **Socket.IO**, **Redis**, **JWT Authentication**, and **Swagger** API documentation.

## Features
- **JWT Authentication & Authorization**: Secure user registration, login, and Passport-JWT route guards (`src/auth/`, `src/users/`).
- **Real-Time Messaging**: WebSocket gateway via Socket.IO with Redis pub/sub adapter for horizontal scaling (`src/socket/`, `src/redis/`).
- **Chats & Messages**: Participant-verified chat rooms and message persistence (`src/chat/`, `src/messages/`).
- **API Documentation**: Interactive Swagger UI powered by `@nestjs/swagger`.
- **Unit & E2E Testing**: Jest test suites across controllers, services, and gateways.

## Tech Stack
- **Framework**: NestJS 11, TypeScript
- **Database**: PostgreSQL, TypeORM
- **Real-Time & Caching**: Socket.IO, Redis (`@socket.io/redis-adapter`, `cache-manager-redis-store`)
- **Security**: `bcrypt`, `passport-jwt`, `class-validator`, `class-transformer`
- **Docs & Testing**: Swagger (`@nestjs/swagger`), Jest, Supertest

## Setup & Run

```bash
# Install dependencies
npm install

# Configure environment variables (PostgreSQL, Redis, JWT secret)
# Start in development mode
npm run start:dev

# Production build & start
npm run build
npm run start:prod
```

## Tests

```bash
# Unit tests
npm test

# End-to-end tests
npm run test:e2e
```
