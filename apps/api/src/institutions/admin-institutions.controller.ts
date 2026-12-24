import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { AuthContext } from '../auth/auth.types.js';
import { CurrentAuth } from '../auth/decorators/current-auth.decorator.js';
import { RequireActiveAccount } from '../auth/decorators/active-account.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { ActiveAccountGuard } from '../auth/guards/active-account.guard.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import {
  createInstitutionSchema,
  updateInstitutionSchema,
  type CreateInstitutionInput,
  type UpdateInstitutionInput,
} from './institution.schemas.js';
import { InstitutionsService } from './institutions.service.js';

@Controller('admin/institutions')
@UseGuards(AuthGuard, RolesGuard, ActiveAccountGuard)
@Roles('admin')
@RequireActiveAccount()
export class AdminInstitutionsController {
  constructor(private readonly institutions: InstitutionsService) {}

  @Get()
  async list() {
    return {
      institutions: await this.institutions.listForAdmin(),
    };
  }

  @Get(':id')
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return {
      institution: await this.institutions.findOneForAdmin(id),
    };
  }

  @Post()
  async create(
    @Body(new ZodValidationPipe(createInstitutionSchema))
    body: CreateInstitutionInput,
    @CurrentAuth() auth: AuthContext,
  ) {
    return {
      institution: await this.institutions.create(body, auth.user.id),
    };
  }

  @Patch(':id')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateInstitutionSchema))
    body: UpdateInstitutionInput,
    @CurrentAuth() auth: AuthContext,
  ) {
    return {
      institution: await this.institutions.update(id, body, auth.user.id),
    };
  }
}
