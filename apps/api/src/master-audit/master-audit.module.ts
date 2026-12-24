import { Module } from '@nestjs/common';
import { AdminMasterAuditController } from './admin-master-audit.controller.js';
import { AuditorMasterAuditController } from './auditor-master-audit.controller.js';
import { MasterAuditService } from './master-audit.service.js';

@Module({
  controllers: [AdminMasterAuditController, AuditorMasterAuditController],
  providers: [MasterAuditService],
})
export class MasterAuditModule {}
