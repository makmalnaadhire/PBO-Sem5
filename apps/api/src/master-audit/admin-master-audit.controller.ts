import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import type { AuthContext } from '../auth/auth.types.js';
import { CurrentAuth } from '../auth/decorators/current-auth.decorator.js';
import { RequireActiveAccount } from '../auth/decorators/active-account.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { ActiveAccountGuard } from '../auth/guards/active-account.guard.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import {
  createIndicatorSchema,
  createZoneSchema,
  saveChecklistDraftSchema,
  updateIndicatorSchema,
  updateZoneSchema,
  type CreateIndicatorInput,
  type CreateZoneInput,
  type SaveChecklistDraftInput,
  type UpdateIndicatorInput,
  type UpdateZoneInput,
} from './master-audit.schemas.js';
import { MasterAuditService } from './master-audit.service.js';

@Controller('admin/master-audit')
@UseGuards(AuthGuard, RolesGuard, ActiveAccountGuard)
@Roles('admin')
@RequireActiveAccount()
export class AdminMasterAuditController {
  constructor(private readonly masterAudit: MasterAuditService) {}

  @Get()
  overview() {
    return this.masterAudit.getAdminOverview();
  }

  @Post('zones')
  async createZone(
    @Body(new ZodValidationPipe(createZoneSchema)) body: CreateZoneInput,
    @CurrentAuth() auth: AuthContext,
  ) {
    return {
      zone: await this.masterAudit.createZone(body, auth.user.id),
    };
  }

  @Patch('zones/:id')
  async updateZone(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateZoneSchema)) body: UpdateZoneInput,
    @CurrentAuth() auth: AuthContext,
  ) {
    return {
      zone: await this.masterAudit.updateZone(id, body, auth.user.id),
    };
  }

  @Post('zones/:zoneId/indicators')
  async createIndicator(
    @Param('zoneId', ParseUUIDPipe) zoneId: string,
    @Body(new ZodValidationPipe(createIndicatorSchema))
    body: CreateIndicatorInput,
    @CurrentAuth() auth: AuthContext,
  ) {
    return {
      indicator: await this.masterAudit.createIndicator(
        zoneId,
        body,
        auth.user.id,
      ),
    };
  }

  @Patch('indicators/:id')
  async updateIndicator(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateIndicatorSchema))
    body: UpdateIndicatorInput,
    @CurrentAuth() auth: AuthContext,
  ) {
    return {
      indicator: await this.masterAudit.updateIndicator(
        id,
        body,
        auth.user.id,
      ),
    };
  }

  @Put('draft')
  async saveDraft(
    @Body(new ZodValidationPipe(saveChecklistDraftSchema))
    body: SaveChecklistDraftInput,
    @CurrentAuth() auth: AuthContext,
  ) {
    return {
      draftVersion: await this.masterAudit.saveDraft(body, auth.user.id),
    };
  }

  @Post('draft/publish')
  async publishDraft(@CurrentAuth() auth: AuthContext) {
    return {
      templateVersion: await this.masterAudit.publishDraft(auth.user.id),
    };
  }
}
