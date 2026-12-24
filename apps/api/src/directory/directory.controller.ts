import {
  Controller,
  Get,
  Param,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import type { AuthUser } from '../auth/auth.types.js';
import { AuthService } from '../auth/auth.service.js';
import { readSessionCookie } from '../auth/session.util.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import {
  listDirectoryQuerySchema,
  type ListDirectoryQuery,
} from './directory.schemas.js';
import { DirectoryService } from './directory.service.js';

@Controller('directory')
export class DirectoryController {
  constructor(
    private readonly directory: DirectoryService,
    private readonly authService: AuthService,
  ) {}

  @Get('institutions')
  async list(
    @Query(new ZodValidationPipe(listDirectoryQuerySchema))
    query: ListDirectoryQuery,
  ) {
    return {
      institutions: await this.directory.listInstitutions(query),
    };
  }

  @Get('institutions/:slug')
  async findOne(@Param('slug') slug: string, @Req() request: Request) {
    let viewer: AuthUser | null = null;
    const token = readSessionCookie(request);
    if (token) {
      try {
        const auth = await this.authService.authenticateSession(token);
        viewer = auth.user;
      } catch {
        viewer = null;
      }
    }
    return this.directory.getInstitutionBySlug(slug, viewer);
  }
}
