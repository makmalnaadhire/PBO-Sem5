import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import type { AuthContext } from '../auth/auth.types.js';
import { CurrentAuth } from '../auth/decorators/current-auth.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { AuditorVerificationService } from './auditor-verification.service.js';
import { sendCredentialFile } from './credential-response.util.js';

@Controller('auditor/credentials')
@UseGuards(AuthGuard, RolesGuard)
@Roles('auditor')
export class AuditorCredentialsController {
  constructor(private readonly auditors: AuditorVerificationService) {}

  @Get(':credentialId')
  async credential(
    @Param('credentialId', ParseUUIDPipe) credentialId: string,
    @CurrentAuth() auth: AuthContext,
    @Res() response: Response,
  ) {
    const file = await this.auditors.getCredentialForOwner(
      credentialId,
      auth.user.id,
    );
    sendCredentialFile(response, file);
  }
}
