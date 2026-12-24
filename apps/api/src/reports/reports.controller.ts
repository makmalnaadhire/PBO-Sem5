import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ThrottlerGuard } from '@nestjs/throttler';
import { memoryStorage } from 'multer';
import type { AuthContext } from '../auth/auth.types.js';
import { RequireActiveAccount } from '../auth/decorators/active-account.decorator.js';
import { CurrentAuth } from '../auth/decorators/current-auth.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { ActiveAccountGuard } from '../auth/guards/active-account.guard.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import {
  MAX_REPORT_MEDIA_BYTES,
  MAX_REPORT_MEDIA_FILES,
} from './report-media-storage.service.js';
import {
  createReportSchema,
  type CreateReportInput,
} from './report.schemas.js';
import { ReportsService } from './reports.service.js';

@Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Post()
  @UseGuards(AuthGuard, RolesGuard, ActiveAccountGuard, ThrottlerGuard)
  @Roles('user')
  @RequireActiveAccount()
  @UseInterceptors(
    FilesInterceptor('photos', MAX_REPORT_MEDIA_FILES + 1, {
      storage: memoryStorage(),
      limits: {
        fileSize: MAX_REPORT_MEDIA_BYTES + 1,
        files: MAX_REPORT_MEDIA_FILES + 1,
      },
    }),
  )
  async create(
    @Body(new ZodValidationPipe(createReportSchema))
    body: CreateReportInput,
    @UploadedFiles() files: Express.Multer.File[] | undefined,
    @CurrentAuth() auth: AuthContext,
  ) {
    return this.reports.createReport(body, files, auth.user.id);
  }

  @Post(':id/upvote')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard, RolesGuard, ActiveAccountGuard)
  @Roles('user')
  @RequireActiveAccount()
  async upvote(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentAuth() auth: AuthContext,
  ) {
    return this.reports.toggleUpvote(id, auth.user.id);
  }

  @Get('published/:id')
  async published(@Param('id', ParseUUIDPipe) id: string) {
    return this.reports.findPublishedReport(id);
  }
}
