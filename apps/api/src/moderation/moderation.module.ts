import { Module } from '@nestjs/common';
import { AdminModerationController } from './admin-moderation.controller.js';
import { ModerationService } from './moderation.service.js';

@Module({
  controllers: [AdminModerationController],
  providers: [ModerationService],
})
export class ModerationModule {}
