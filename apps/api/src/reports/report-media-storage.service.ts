import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

export const MAX_REPORT_MEDIA_FILES = 5;
export const MAX_REPORT_MEDIA_BYTES = 5 * 1024 * 1024;

interface ImageType {
  mimeType: string;
  extension: string;
}

export interface ValidatedReportMedia {
  buffer: Buffer;
  mimeType: string;
  extension: string;
  originalName: string;
  sizeBytes: number;
  sortOrder: number;
}

export interface SavedReportMedia extends ValidatedReportMedia {
  storageKey: string;
}

@Injectable()
export class ReportMediaStorageService {
  private readonly baseDir = path.resolve(
    process.env.STORAGE_DIR ?? 'storage',
  );

  validateMany(
    files: Express.Multer.File[] | undefined,
  ): ValidatedReportMedia[] {
    if (!files || files.length === 0) {
      throw this.invalidMedia(
        'Minimal satu foto bukti wajib diunggah.',
        'REPORT_MEDIA_REQUIRED',
      );
    }
    if (files.length > MAX_REPORT_MEDIA_FILES) {
      const rejected = files
        .slice(MAX_REPORT_MEDIA_FILES)
        .map((file) => this.fileLabel(file));
      throw this.invalidMedia(
        `Maksimal ${MAX_REPORT_MEDIA_FILES} foto bukti per laporan. Berkas yang ditolak: ${rejected.join(', ')}.`,
        'REPORT_MEDIA_TOO_MANY',
      );
    }

    return files.map((file, index) => {
      const label = this.fileLabel(file);
      if (!file.buffer || file.buffer.length === 0) {
        throw this.invalidMedia(
          `Berkas foto ${label} kosong.`,
          'REPORT_MEDIA_EMPTY',
        );
      }
      if (file.buffer.length > MAX_REPORT_MEDIA_BYTES) {
        throw this.invalidMedia(
          `Ukuran foto ${label} melebihi batas maksimal 5 MB.`,
          'REPORT_MEDIA_TOO_LARGE',
        );
      }
      const detected = this.detectType(file.buffer);
      if (!detected) {
        throw this.invalidMedia(
          `Isi foto ${label} harus berupa gambar JPEG, PNG, atau WebP yang valid.`,
          'REPORT_MEDIA_TYPE_INVALID',
        );
      }
      const baseName = path.basename(file.originalname);
      let sanitizedName = '';
      for (let nameIndex = 0; nameIndex < baseName.length; nameIndex += 1) {
        const code = baseName.charCodeAt(nameIndex);
        if (code > 0x1f && code !== 0x7f) {
          sanitizedName += baseName[nameIndex];
        }
      }
      sanitizedName = sanitizedName.slice(0, 255);
      return {
        buffer: file.buffer,
        mimeType: detected.mimeType,
        extension: detected.extension,
        originalName: sanitizedName || `bukti-${index + 1}.${detected.extension}`,
        sizeBytes: file.buffer.length,
        sortOrder: index,
      };
    });
  }

  async saveAll(
    media: ValidatedReportMedia[],
  ): Promise<SavedReportMedia[]> {
    const directory = path.join(this.baseDir, 'reports');
    await mkdir(directory, { recursive: true });
    const saved: SavedReportMedia[] = [];
    for (const item of media) {
      const fileName = `${randomUUID()}.${item.extension}`;
      await writeFile(path.join(directory, fileName), item.buffer);
      saved.push({ ...item, storageKey: `reports/${fileName}` });
    }
    return saved;
  }

  async removeMany(storageKeys: string[]): Promise<void> {
    for (const storageKey of storageKeys) {
      await this.remove(storageKey).catch(() => undefined);
    }
  }

  async read(storageKey: string): Promise<Buffer> {
    const fullPath = this.resolveStoragePath(storageKey);
    try {
      return await readFile(fullPath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new NotFoundException({
          code: 'REPORT_MEDIA_FILE_MISSING',
          message: 'Berkas bukti laporan tidak ditemukan.',
        });
      }
      throw error;
    }
  }

  private fileLabel(file: Express.Multer.File): string {
    const baseName = path.basename(file.originalname ?? '').trim();
    return baseName || 'berkas tanpa nama';
  }

  private async remove(storageKey: string): Promise<void> {
    const fullPath = this.resolveStoragePath(storageKey);
    try {
      await unlink(fullPath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw error;
      }
    }
  }

  private resolveStoragePath(storageKey: string): string {
    const fullPath = path.resolve(this.baseDir, storageKey);
    if (!fullPath.startsWith(`${this.baseDir}${path.sep}`)) {
      throw new NotFoundException({
        code: 'REPORT_MEDIA_FILE_MISSING',
        message: 'Berkas bukti laporan tidak ditemukan.',
      });
    }
    return fullPath;
  }

  private detectType(buffer: Buffer): ImageType | null {
    if (
      buffer.length >= 8 &&
      buffer
        .subarray(0, 8)
        .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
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

  private invalidMedia(message: string, code: string): BadRequestException {
    return new BadRequestException({
      code,
      message,
      fieldErrors: { photos: [message] },
    });
  }
}
