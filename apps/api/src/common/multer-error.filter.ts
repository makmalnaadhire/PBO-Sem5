import {
  Catch,
  HttpStatus,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';
import { MulterError } from 'multer';

@Catch(MulterError)
export class MulterErrorFilter implements ExceptionFilter {
  catch(exception: MulterError, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const isSizeError = exception.code === 'LIMIT_FILE_SIZE';
    const message = isSizeError
      ? 'Ukuran berkas melebihi batas unggahan.'
      : 'Jumlah atau field berkas unggahan tidak valid.';
    const field = exception.field ?? 'photos';
    response.status(isSizeError ? HttpStatus.PAYLOAD_TOO_LARGE : HttpStatus.BAD_REQUEST).json({
      code: 'UPLOAD_REJECTED',
      message,
      fieldErrors: { [field]: [message] },
    });
  }
}
