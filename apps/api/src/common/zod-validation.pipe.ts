import { BadRequestException, type PipeTransform } from '@nestjs/common';
import type { ZodType } from 'zod';

export class ZodValidationPipe implements PipeTransform {
  constructor(private readonly schema: ZodType) {}

  transform(value: unknown): unknown {
    const result = this.schema.safeParse(value);
    if (result.success) {
      return result.data;
    }

    const fieldErrors: Record<string, string[]> = {};
    for (const issue of result.error.issues) {
      const field = issue.path.length > 0 ? issue.path.join('.') : 'form';
      (fieldErrors[field] ??= []).push(issue.message);
    }

    throw new BadRequestException({
      code: 'VALIDATION_ERROR',
      message: 'Periksa kembali data yang dikirim.',
      fieldErrors,
    });
  }
}
