import { Controller, Get } from '@nestjs/common';
import { InstitutionsService } from './institutions.service.js';

@Controller('institutions')
export class InstitutionsController {
  constructor(private readonly institutions: InstitutionsService) {}

  @Get('active-options')
  async activeOptions() {
    return {
      institutions: await this.institutions.findActiveOptions(),
    };
  }
}
