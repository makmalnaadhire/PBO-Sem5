import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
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
import { sendReportMedia } from './report-media-response.util.js';
import { ReportsService } from './reports.service.js';

@Controller('me/reports')
@UseGuards(AuthGuard, RolesGuard, ActiveAccountGuard)
@Roles('user')
@RequireActiveAccount()
export class UserReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get()
  async list(@CurrentAuth() auth: AuthContext) {
    return {
      reports: await this.reports.listForUser(auth.user.id),
    };
  }

  @Get(':id')
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentAuth() auth: AuthContext,
  ) {
    return this.reports.findOneForUser(id, auth.user.id);
  }

  @Get(':id/media/:mediaId')
  async media(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('mediaId', ParseUUIDPipe) mediaId: string,
    @CurrentAuth() auth: AuthContext,
    @Res() response: Response,
  ) {
    const file = await this.reports.getOwnMedia(id, mediaId, auth.user.id);
    sendReportMedia(response, file);
  }
}

@Controller('admin/reports')
@UseGuards(AuthGuard, RolesGuard, ActiveAccountGuard)
@Roles('admin')
@RequireActiveAccount()
export class AdminReportMediaController {
  constructor(private readonly reports: ReportsService) {}

  @Get(':id/media/:mediaId')
  async media(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('mediaId', ParseUUIDPipe) mediaId: string,
    @CurrentAuth() auth: AuthContext,
    @Res() response: Response,
  ) {
    const file = await this.reports.getMediaForAdmin(
      id,
      mediaId,
      auth.user.id,
    );
    sendReportMedia(response, file);
  }
}
