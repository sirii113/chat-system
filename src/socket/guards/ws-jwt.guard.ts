import {
  CanActivate,
  ExecutionContext,
  Injectable,
} from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';

@Injectable()
export class WsJwtGuard implements CanActivate {

  constructor(
    private readonly jwtService: JwtService,
  ) {}

  canActivate(
    context: ExecutionContext,
  ): boolean {

    const client =
      context.switchToWs().getClient<any>();

    const token =
      client.handshake.auth?.token;

    if (!token) {
      return false;
    }

    try {

      client.user =
        this.jwtService.verify(token);

      return true;

    } catch {

      return false;

    }
  }
}