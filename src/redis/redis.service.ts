import { Injectable, OnModuleInit } from '@nestjs/common';
import { createClient, RedisClientType } from 'redis';

@Injectable()
export class RedisService implements OnModuleInit {
  private client: RedisClientType;
  private useMemoryFallback = false;
  private memoryStore = new Map<string, string>();

  constructor() {
    this.client = createClient({
      url: process.env.REDIS_URL || 'redis://127.0.0.1:6379',
      socket: {
        connectTimeout: 1500,
        reconnectStrategy: false,
      },
    });

    this.client.on('error', () => {
      this.useMemoryFallback = true;
    });
  }

  async onModuleInit() {
    if (process.env.REDIS_DISABLED === 'true') {
      this.useMemoryFallback = true;
      return;
    }
    try {
      await this.client.connect();
      console.log('✅ Redis Connected');
    } catch {
      this.useMemoryFallback = true;
      console.warn('⚠️ Redis unavailable, using in-memory store fallback');
    }
  }

  async set(key: string, value: string) {
    if (this.useMemoryFallback) {
      this.memoryStore.set(key, value);
      return;
    }
    await this.client.set(key, value);
  }

  async get(key: string) {
    if (this.useMemoryFallback) {
      return this.memoryStore.get(key) ?? null;
    }
    return await this.client.get(key);
  }

  async del(key: string) {
    if (this.useMemoryFallback) {
      return this.memoryStore.delete(key) ? 1 : 0;
    }
    return await this.client.del(key);
  }
}
