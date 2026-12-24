import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import type { AuthContext } from '../auth/auth.types.js';
import { RequireActiveAccount } from '../auth/decorators/active-account.decorator.js';
import { CurrentAuth } from '../auth/decorators/current-auth.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { ActiveAccountGuard } from '../auth/guards/active-account.guard.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import {
  exportQuerySchema,
  type ExportQuery,
} from './audit.schemas.js';
import { ExportsService } from './exports.service.js';

@Controller('audits')
@UseGuards(AuthGuard, RolesGuard, ActiveAccountGuard)
@Roles('admin', 'auditor')
@RequireActiveAccount()
export class ExportsController {
  constructor(private readonly exports: ExportsService) {}

  @Get(':id/export')
  async export(
    @Param('id', ParseUUIDPipe) id: string,
    @Query(new ZodValidationPipe(exportQuerySchema)) query: ExportQuery,
    @CurrentAuth() auth: AuthContext,
    @Res() response: Response,
  ) {
    const file = await this.exports.exportAudit(id, query.format, auth.user);
    response.setHeader('Content-Type', file.contentType);
    response.setHeader('Content-Length', file.buffer.length);
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="${file.filename}"`,
    );
    response.setHeader('Cache-Control', 'private, no-store');
    response.send(file.buffer);
  }
}
