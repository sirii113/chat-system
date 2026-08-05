import { IoAdapter } from '@nestjs/platform-socket.io';
import { ServerOptions } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient } from 'redis';

export class RedisIoAdapter extends IoAdapter {
  private adapterConstructor: ReturnType<typeof createAdapter>;

  async connectToRedis() {
    const pubClient = createClient({
      url: 'redis://localhost:6379',
    });

    const subClient = pubClient.duplicate();

    pubClient.on('error', (err) =>
      console.log('Redis Pub Error', err),
    );

    subClient.on('error', (err) =>
      console.log('Redis Sub Error', err),
    );

    await Promise.all([
      pubClient.connect(),
      subClient.connect(),
    ]);

    this.adapterConstructor = createAdapter(
      pubClient,
      subClient,
    );

    console.log('Redis connected');
  }

  createIOServer(
    port: number,
    options?: ServerOptions,
  ) {
    const server = super.createIOServer(port, options);

    server.adapter(this.adapterConstructor);

    return server;
  }
}