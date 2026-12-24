import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Post,
  Put,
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
import { sendReportMedia } from '../reports/report-media-response.util.js';
import {
  monitorDecisionSchema,
  monitorNoteSchema,
  reviewTaskSchema,
  stagePayloadSchema,
  type MonitorDecisionInput,
  type MonitorNoteInput,
  type ReviewTaskInput,
  type StagePayloadInput,
} from './audit.schemas.js';
import { AuditsService } from './audits.service.js';

@Controller('auditor/tasks')
@UseGuards(AuthGuard, RolesGuard, ActiveAccountGuard)
@Roles('auditor')
@RequireActiveAccount()
export class AuditorTasksController {
  constructor(private readonly audits: AuditsService) {}

  @Get()
  async list(@CurrentAuth() auth: AuthContext) {
    return {
      tasks: await this.audits.listTasksForAuditor(auth.user.id),
    };
  }

  @Get(':id')
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentAuth() auth: AuthContext,
  ) {
    return this.audits.getTaskForAuditor(id, auth.user.id);
  }

  @Get(':id/media/:mediaId')
  async media(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('mediaId', ParseUUIDPipe) mediaId: string,
    @CurrentAuth() auth: AuthContext,
    @Res() response: Response,
  ) {
    const file = await this.audits.getTaskMedia(id, mediaId, auth.user.id);
    sendReportMedia(response, file);
  }

  @Post(':id/review')
  async review(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(reviewTaskSchema))
    body: ReviewTaskInput,
    @CurrentAuth() auth: AuthContext,
  ) {
    return this.audits.reviewTask(id, auth.user.id, body);
  }

  @Put(':id/stages/:stage')
  async saveStage(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('stage', ParseIntPipe) stage: number,
    @Body(new ZodValidationPipe(stagePayloadSchema))
    body: StagePayloadInput,
    @CurrentAuth() auth: AuthContext,
  ) {
    return this.audits.saveStage(id, stage, auth.user.id, body);
  }

  @Post(':id/publish')
  async publish(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentAuth() auth: AuthContext,
  ) {
    return this.audits.publishTask(id, auth.user.id);
  }

  @Post(':id/resubmit')
  async resubmit(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentAuth() auth: AuthContext,
  ) {
    return this.audits.resubmitTask(id, auth.user.id);
  }

  @Post(':id/notes')
  async addNote(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(monitorNoteSchema))
    body: MonitorNoteInput,
    @CurrentAuth() auth: AuthContext,
  ) {
    return this.audits.addMonitorNote(id, auth.user.id, body);
  }

  @Post(':id/monitor-decision')
  async monitorDecision(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(monitorDecisionSchema))
    body: MonitorDecisionInput,
    @CurrentAuth() auth: AuthContext,
  ) {
    return this.audits.monitorDecision(id, auth.user.id, body);
  }
}
