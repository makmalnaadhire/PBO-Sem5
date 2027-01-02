import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

export const MAX_CREDENTIAL_BYTES = 5 * 1024 * 1024;
export const MAX_CREDENTIAL_FILES = 3;

interface CredentialType {
  mimeType: string;
  extension: string;
}

export interface ValidatedCredential {
  buffer: Buffer;
  mimeType: string;
  extension: string;
  originalName: string;
  sizeBytes: number;
}

@Injectable()
export class CredentialStorageService {
  private readonly baseDir = path.resolve(
    process.env.STORAGE_DIR ?? 'storage',
  );

  validateAll(files: Express.Multer.File[] = []): ValidatedCredential[] {
    if (files.length > MAX_CREDENTIAL_FILES) {
      throw this.invalidCredential(
        `Maksimal ${MAX_CREDENTIAL_FILES} dokumen kredensial.`,
        'CREDENTIAL_TOO_MANY',
        'credential',
      );
    }
    if (files.length === 0) {
      return [this.validate()];
    }
    return files.map((file) => this.validate(file));
  }

  validate(file?: Express.Multer.File): ValidatedCredential {
    if (!file || !file.buffer || file.buffer.length === 0) {
      throw this.invalidCredential(
        'Dokumen kredensial wajib diunggah.',
        'CREDENTIAL_REQUIRED',
        'credential',
      );
    }

    if (file.buffer.length > MAX_CREDENTIAL_BYTES) {
      throw this.invalidCredential(
        'Ukuran dokumen kredensial maksimal 5 MB.',
        'CREDENTIAL_TOO_LARGE',
        'credential',
      );
    }

    const detected = this.detectType(file.buffer);
    if (!detected) {
      throw this.invalidCredential(
        'Dokumen kredensial harus berupa PDF, JPEG, PNG, atau WebP.',
        'CREDENTIAL_TYPE_INVALID',
        'credential',
      );
    }

    const baseName = path.basename(file.originalname);
    let sanitizedName = '';
    for (let index = 0; index < baseName.length; index += 1) {
      const code = baseName.charCodeAt(index);
      if (code > 0x1f && code !== 0x7f) {
        sanitizedName += baseName[index];
      }
    }
    sanitizedName = sanitizedName.slice(0, 255);
    const originalName =
      sanitizedName || `kredensial.${detected.extension}`;

    return {
      buffer: file.buffer,
      mimeType: detected.mimeType,
      extension: detected.extension,
      originalName,
      sizeBytes: file.buffer.length,
    };
  }

  async save(
    credential: ValidatedCredential,
  ): Promise<{ storageKey: string }> {
    const directory = path.join(this.baseDir, 'credentials');
    await mkdir(directory, { recursive: true });
    const fileName = `${randomUUID()}.${credential.extension}`;
    await writeFile(path.join(directory, fileName), credential.buffer);
    return { storageKey: `credentials/${fileName}` };
  }

  async read(storageKey: string): Promise<Buffer> {
    const fullPath = path.resolve(this.baseDir, storageKey);
    if (!fullPath.startsWith(`${this.baseDir}${path.sep}`)) {
      throw new NotFoundException({
        code: 'CREDENTIAL_FILE_MISSING',
        message: 'Berkas kredensial tidak ditemukan.',
      });
    }
    try {
      return await readFile(fullPath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new NotFoundException({
          code: 'CREDENTIAL_FILE_MISSING',
          message: 'Berkas kredensial tidak ditemukan.',
        });
      }
      throw error;
    }
  }

  async remove(storageKey: string): Promise<void> {
    const fullPath = path.resolve(this.baseDir, storageKey);
    if (!fullPath.startsWith(`${this.baseDir}${path.sep}`)) {
      return;
    }
    try {
      await unlink(fullPath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw error;
      }
    }
  }

  private detectType(buffer: Buffer): CredentialType | null {
    if (buffer.subarray(0, 5).toString('ascii') === '%PDF-') {
      return { mimeType: 'application/pdf', extension: 'pdf' };
    }
    if (
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      )
    ) {
      return { mimeType: 'image/png', extension: 'png' };
    }
    if (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    ) {
      return { mimeType: 'image/jpeg', extension: 'jpg' };
    }
    if (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
      return { mimeType: 'image/webp', extension: 'webp' };
    }
    return null;
  }

  private invalidCredential(
    message: string,
    code: string,
    field: string,
  ): BadRequestException {
    return new BadRequestException({
      code,
      message,
      fieldErrors: { [field]: [message] },
    });
  }
}
