import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { AuthContext } from '../auth/auth.types.js';
import { RequireActiveAccount } from '../auth/decorators/active-account.decorator.js';
import { CurrentAuth } from '../auth/decorators/current-auth.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { ActiveAccountGuard } from '../auth/guards/active-account.guard.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { BookmarksService } from './bookmarks.service.js';

@Controller('me/bookmarks')
@UseGuards(AuthGuard, RolesGuard, ActiveAccountGuard)
@Roles('user')
@RequireActiveAccount()
export class UserBookmarksController {
  constructor(private readonly bookmarks: BookmarksService) {}

  @Get()
  async list(@CurrentAuth() auth: AuthContext) {
    return {
      bookmarks: await this.bookmarks.listForUser(auth.user.id),
    };
  }
}

@Controller('institutions')
@UseGuards(AuthGuard, RolesGuard, ActiveAccountGuard)
@Roles('user')
@RequireActiveAccount()
export class InstitutionBookmarkController {
  constructor(private readonly bookmarks: BookmarksService) {}

  @Post(':id/bookmark')
  async toggle(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentAuth() auth: AuthContext,
  ) {
    return this.bookmarks.toggleBookmark(auth.user.id, id);
  }
}
