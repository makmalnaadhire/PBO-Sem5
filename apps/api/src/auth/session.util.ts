import type { Request, Response } from 'express';
import { SESSION_COOKIE, SESSION_TTL_MS } from './session.constants.js';

export function readSessionCookie(request: Request): string | null {
  const header = request.headers.cookie;
  if (!header) {
    return null;
  }

  for (const item of header.split(';')) {
    const separator = item.indexOf('=');
    if (separator === -1) {
      continue;
    }
    const name = item.slice(0, separator).trim();
    if (name !== SESSION_COOKIE) {
      continue;
    }
    const raw = item.slice(separator + 1).trim();
    try {
      return decodeURIComponent(raw) || null;
    } catch {
      return null;
    }
  }

  return null;
}

export function setSessionCookie(response: Response, token: string): void {
  response.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_MS,
  });
}

export function clearSessionCookie(response: Response): void {
  response.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  });
}
