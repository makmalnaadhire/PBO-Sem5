import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { memoryStorage } from 'multer';
import {
  loginSchema,
  registerAuditorSchema,
  registerUserSchema,
  type LoginInput,
  type RegisterAuditorInput,
  type RegisterUserInput,
} from './auth.schemas.js';
import { AuthService } from './auth.service.js';
import {
  MAX_CREDENTIAL_BYTES,
  MAX_CREDENTIAL_FILES,
} from './credential-storage.service.js';
import type { AuthContext, AuthUser } from './auth.types.js';
import { CurrentAuth } from './decorators/current-auth.decorator.js';
import { AuthGuard } from './guards/auth.guard.js';
import {
  clearSessionCookie,
  readSessionCookie,
  setSessionCookie,
} from './session.util.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @UseGuards(ThrottlerGuard)
  async register(
    @Body(new ZodValidationPipe(registerUserSchema))
    body: RegisterUserInput,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authService.registerUser(body);
    setSessionCookie(response, result.sessionToken);
    return {
      user: result.user,
      auditorProfile: result.auditorProfile,
      redirectTo: result.redirectTo,
    };
  }

  @Post('register/auditor')
  @UseGuards(ThrottlerGuard)
  @UseInterceptors(
    FilesInterceptor('credential', MAX_CREDENTIAL_FILES + 1, {
      storage: memoryStorage(),
      limits: {
        fileSize: MAX_CREDENTIAL_BYTES,
        files: MAX_CREDENTIAL_FILES + 1,
      },
    }),
  )
  async registerAuditor(
    @Body(new ZodValidationPipe(registerAuditorSchema))
    body: RegisterAuditorInput,
    @UploadedFiles() files: Express.Multer.File[] | undefined,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authService.registerAuditor(body, files);
    setSessionCookie(response, result.sessionToken);
    return {
      user: result.user,
      auditorProfile: result.auditorProfile,
      redirectTo: result.redirectTo,
    };
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard)
  async login(
    @Body(new ZodValidationPipe(loginSchema)) body: LoginInput,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authService.login(body);
    setSessionCookie(response, result.sessionToken);
    return {
      user: result.user,
      auditorProfile: result.auditorProfile,
      redirectTo: result.redirectTo,
    };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.authService.logout(readSessionCookie(request));
    clearSessionCookie(response);
    return { ok: true };
  }

  @Get('me')
  @UseGuards(AuthGuard)
  me(@CurrentAuth() auth: AuthContext): {
    user: AuthUser;
    auditorProfile: AuthContext['auditorProfile'];
  } {
    return {
      user: auth.user,
      auditorProfile: auth.auditorProfile,
    };
  }
}
