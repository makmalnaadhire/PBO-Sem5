import { Module } from '@nestjs/common';
import { AdminAuditorsController } from './admin-auditors.controller.js';
import { AuditorController } from './auditor.controller.js';
import { AuditorCredentialsController } from './auditor-credentials.controller.js';
import { AuditorVerificationService } from './auditor-verification.service.js';

@Module({
  controllers: [
    AuditorController,
    AdminAuditorsController,
    AuditorCredentialsController,
  ],
  providers: [AuditorVerificationService],
})
export class AuditorModule {}
