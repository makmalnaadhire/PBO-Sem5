import { Module } from '@nestjs/common';
import {
  InstitutionBookmarkController,
  UserBookmarksController,
} from './bookmarks.controller.js';
import { BookmarksService } from './bookmarks.service.js';

@Module({
  controllers: [UserBookmarksController, InstitutionBookmarkController],
  providers: [BookmarksService],
})
export class BookmarksModule {}
