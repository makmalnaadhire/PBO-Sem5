import {
  ForbiddenException,
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';

const MUTATING_METHODS: Record<string, true> = {
  POST: true,
  PUT: true,
  PATCH: true,
  DELETE: true,
};

@Injectable()
export class CsrfOriginGuard implements CanActivate {
  private readonly allowedOrigins = (
    process.env.WEB_ORIGIN ?? 'http://localhost:3001'
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    if (!MUTATING_METHODS[request.method]) {
      return true;
    }

    const origin = request.headers.origin;
    const fetchSite = request.headers['sec-fetch-site'];

    if (
      (origin && !this.allowedOrigins.includes(origin)) ||
      (!origin && fetchSite === 'cross-site')
    ) {
      throw new ForbiddenException({
        code: 'CSRF_ORIGIN_BLOCKED',
        message: 'Permintaan lintas situs ditolak.',
      });
    }

    return true;
  }
}
