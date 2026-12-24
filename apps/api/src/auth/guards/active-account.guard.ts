import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ACTIVE_ACCOUNT_KEY } from '../decorators/active-account.decorator.js';
import type { AuthenticatedRequest } from '../auth.types.js';

@Injectable()
export class ActiveAccountGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiresActive = this.reflector.getAllAndOverride<boolean>(
      ACTIVE_ACCOUNT_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiresActive) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest>();
    if (!request.auth) {
      throw new UnauthorizedException({
        code: 'UNAUTHENTICATED',
        message: 'Silakan masuk terlebih dahulu.',
      });
    }

    if (request.auth.user.status !== 'active') {
      throw new ForbiddenException({
        code: 'ACCOUNT_NOT_ACTIVE',
        message:
          'Akun auditor belum aktif. Pantau halaman status pengajuan Anda.',
      });
    }

    return true;
  }
}
