import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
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
import {
  listAuditorsQuerySchema,
  verifyAuditorSchema,
  type ListAuditorsQuery,
  type VerifyAuditorInput,
} from './auditor-verification.schemas.js';
import { AuditorVerificationService } from './auditor-verification.service.js';
import { sendCredentialFile } from './credential-response.util.js';

@Controller('admin/auditors')
@UseGuards(AuthGuard, RolesGuard, ActiveAccountGuard)
@Roles('admin')
@RequireActiveAccount()
export class AdminAuditorsController {
  constructor(private readonly auditors: AuditorVerificationService) {}

  @Get()
  async list(
    @Query(new ZodValidationPipe(listAuditorsQuerySchema))
    query: ListAuditorsQuery,
  ) {
    return {
      auditors: await this.auditors.listAuditors(query),
    };
  }

  @Patch(':userId/verification')
  async verify(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body(new ZodValidationPipe(verifyAuditorSchema))
    body: VerifyAuditorInput,
    @CurrentAuth() auth: AuthContext,
  ) {
    return {
      auditor: await this.auditors.verifyAuditor(userId, body, auth.user.id),
    };
  }

  @Get(':userId/credentials/:credentialId')
  async credential(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Param('credentialId', ParseUUIDPipe) credentialId: string,
    @CurrentAuth() auth: AuthContext,
    @Res() response: Response,
  ) {
    const file = await this.auditors.getCredentialForAdmin(
      userId,
      credentialId,
      auth.user.id,
    );
    sendCredentialFile(response, file);
  }
}
