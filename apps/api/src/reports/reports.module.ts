import { Module } from '@nestjs/common';
import { ReportMediaStorageService } from './report-media-storage.service.js';
import { ReportsController } from './reports.controller.js';
import { ReportsService } from './reports.service.js';
import {
  AdminReportMediaController,
  UserReportsController,
} from './user-reports.controller.js';

@Module({
  controllers: [
    ReportsController,
    UserReportsController,
    AdminReportMediaController,
  ],
  providers: [ReportsService, ReportMediaStorageService],
  exports: [ReportsService, ReportMediaStorageService],
})
export class ReportsModule {}
