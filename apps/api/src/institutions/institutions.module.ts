import { Module } from '@nestjs/common';
import { AdminInstitutionsController } from './admin-institutions.controller.js';
import { InstitutionsController } from './institutions.controller.js';
import { InstitutionsService } from './institutions.service.js';

@Module({
  controllers: [InstitutionsController, AdminInstitutionsController],
  providers: [InstitutionsService],
})
export class InstitutionsModule {}
