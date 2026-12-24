import { Controller, Get, UseGuards } from '@nestjs/common';
import { RequireActiveAccount } from '../auth/decorators/active-account.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { ActiveAccountGuard } from '../auth/guards/active-account.guard.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { MasterAuditService } from './master-audit.service.js';

@Controller('auditor/master-audit')
@UseGuards(AuthGuard, RolesGuard, ActiveAccountGuard)
@Roles('auditor')
@RequireActiveAccount()
export class AuditorMasterAuditController {
  constructor(private readonly masterAudit: MasterAuditService) {}

  @Get()
  async activeTemplate() {
    return {
      template: await this.masterAudit.getActiveTemplateForAuditor(),
    };
  }
}
