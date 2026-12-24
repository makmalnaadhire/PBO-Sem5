import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import type { AuthContext } from '../auth/auth.types.js';
import { RequireActiveAccount } from '../auth/decorators/active-account.decorator.js';
import { CurrentAuth } from '../auth/decorators/current-auth.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { ActiveAccountGuard } from '../auth/guards/active-account.guard.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import {
  auditLogQuerySchema,
  type AuditLogQuery,
} from './audit-logs.schemas.js';
import { AuditLogsService } from './audit-logs.service.js';

@Controller('audit-logs')
@UseGuards(AuthGuard, RolesGuard, ActiveAccountGuard)
@Roles('admin', 'auditor')
@RequireActiveAccount()
export class AuditLogsController {
  constructor(private readonly auditLogs: AuditLogsService) {}

  @Get()
  list(
    @Query(new ZodValidationPipe(auditLogQuerySchema))
    query: AuditLogQuery,
    @CurrentAuth() auth: AuthContext,
  ) {
    return this.auditLogs.list(query, auth.user);
  }
}
