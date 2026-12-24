import { Module } from '@nestjs/common';
import { ReportsModule } from '../reports/reports.module.js';
import { AdminAuditsController } from './admin-audits.controller.js';
import { AuditorTasksController } from './auditor-tasks.controller.js';
import { AuditsService } from './audits.service.js';
import { ExportsController } from './exports.controller.js';
import { ExportsService } from './exports.service.js';

@Module({
  imports: [ReportsModule],
  controllers: [
    AdminAuditsController,
    AuditorTasksController,
    ExportsController,
  ],
  providers: [AuditsService, ExportsService],
})
export class AuditsModule {}
