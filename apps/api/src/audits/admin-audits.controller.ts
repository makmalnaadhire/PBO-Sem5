import {
  Body,
  Controller,
  Get,
  Post,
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
  assignAuditSchema,
  type AssignAuditInput,
} from './audit.schemas.js';
import { AuditsService } from './audits.service.js';

@Controller('admin/audits')
@UseGuards(AuthGuard, RolesGuard, ActiveAccountGuard)
@Roles('admin')
@RequireActiveAccount()
export class AdminAuditsController {
  constructor(private readonly audits: AuditsService) {}

  @Get()
  overview() {
    return this.audits.getAdminOverview();
  }

  @Post('assign')
  async assign(
    @Body(new ZodValidationPipe(assignAuditSchema))
    body: AssignAuditInput,
    @CurrentAuth() auth: AuthContext,
  ) {
    return {
      audit: await this.audits.assignAudit(body, auth.user.id),
    };
  }
}
