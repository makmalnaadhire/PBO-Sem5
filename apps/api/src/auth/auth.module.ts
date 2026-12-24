import { Global, Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { CredentialStorageService } from './credential-storage.service.js';
import { ActiveAccountGuard } from './guards/active-account.guard.js';
import { AuthGuard } from './guards/auth.guard.js';
import { RolesGuard } from './guards/roles.guard.js';

@Global()
@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    CredentialStorageService,
    AuthGuard,
    RolesGuard,
    ActiveAccountGuard,
  ],
  exports: [
    AuthService,
    CredentialStorageService,
    AuthGuard,
    RolesGuard,
    ActiveAccountGuard,
  ],
})
export class AuthModule {}
