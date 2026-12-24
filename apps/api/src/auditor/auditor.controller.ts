import { Controller, Get, UseGuards } from '@nestjs/common';
import type { AuthContext } from '../auth/auth.types.js';
import { CurrentAuth } from '../auth/decorators/current-auth.decorator.js';
import { RequireActiveAccount } from '../auth/decorators/active-account.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { ActiveAccountGuard } from '../auth/guards/active-account.guard.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';

@Controller('auditor')
@UseGuards(AuthGuard, RolesGuard, ActiveAccountGuard)
@Roles('auditor')
@RequireActiveAccount()
export class AuditorController {
  @Get('me')
  me(@CurrentAuth() auth: AuthContext): {
    user: AuthContext['user'];
    auditorProfile: AuthContext['auditorProfile'];
  } {
    return {
      user: auth.user,
      auditorProfile: auth.auditorProfile,
    };
  }
}
