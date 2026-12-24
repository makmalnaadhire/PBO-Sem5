import 'dotenv/config';
import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuditorModule } from './auditor/auditor.module.js';
import { AuthModule } from './auth/auth.module.js';
import { InstitutionsModule } from './institutions/institutions.module.js';
import { MasterAuditModule } from './master-audit/master-audit.module.js';
import { ModerationModule } from './moderation/moderation.module.js';
import { ReportsModule } from './reports/reports.module.js';
import { BookmarksModule } from './bookmarks/bookmarks.module.js';
import { DirectoryModule } from './directory/directory.module.js';
import { AuditsModule } from './audits/audits.module.js';
import { AuditLogsModule } from './audit-logs/audit-logs.module.js';
import { CsrfOriginGuard } from './common/csrf-origin.guard.js';
import { MulterErrorFilter } from './common/multer-error.filter.js';
import { PrismaModule } from './prisma/prisma.module.js';

@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        name: 'default',
        ttl: 60_000,
        limit: 10,
      },
    ]),
    PrismaModule,
    AuthModule,
    AuditorModule,
    InstitutionsModule,
    MasterAuditModule,
    ModerationModule,
    ReportsModule,
    BookmarksModule,
    DirectoryModule,
    AuditsModule,
    AuditLogsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: CsrfOriginGuard,
    },
    {
      provide: APP_FILTER,
      useClass: MulterErrorFilter,
    },
  ],
})
export class AppModule {}
