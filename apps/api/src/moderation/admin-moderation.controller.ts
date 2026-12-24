import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { AuthContext } from '../auth/auth.types.js';
import { RequireActiveAccount } from '../auth/decorators/active-account.decorator.js';
import { CurrentAuth } from '../auth/decorators/current-auth.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { ActiveAccountGuard } from '../auth/guards/active-account.guard.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import {
  archiveReportSchema,
  listModerationReportsQuerySchema,
  type ArchiveReportInput,
  type ListModerationReportsQuery,
} from './moderation.schemas.js';
import { ModerationService } from './moderation.service.js';

@Controller('admin/moderation')
@UseGuards(AuthGuard, RolesGuard, ActiveAccountGuard)
@Roles('admin')
@RequireActiveAccount()
export class AdminModerationController {
  constructor(private readonly moderation: ModerationService) {}

  @Get('status-counts')
  async statusCounts() {
    return { counts: await this.moderation.getStatusCounts() };
  }

  @Get('reports')
  async list(
    @Query(new ZodValidationPipe(listModerationReportsQuerySchema))
    query: ListModerationReportsQuery,
  ) {
    return {
      reports: await this.moderation.listReports(query),
    };
  }

  @Post('reports/:id/archive')
  async archive(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(archiveReportSchema))
    body: ArchiveReportInput,
    @CurrentAuth() auth: AuthContext,
  ) {
    return this.moderation.archiveReport(id, body, auth.user.id);
  }
}
