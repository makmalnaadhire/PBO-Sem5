import type { Response } from 'express';

export interface CredentialFile {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
}

export function sendCredentialFile(
  response: Response,
  file: CredentialFile,
): void {
  const safeName = file.originalName.replace(/[\r\n"\\]/g, '_') || 'kredensial';
  response.setHeader('Content-Type', file.mimeType);
  response.setHeader('Content-Length', file.buffer.length);
  response.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Cache-Control', 'private, no-store');
  response.send(file.buffer);
}
