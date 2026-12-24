import { SetMetadata } from '@nestjs/common';
import type { UserRoleValue } from '../auth.types.js';

export const ROLES_KEY = 'edutrax_roles';

export const Roles = (...roles: UserRoleValue[]) =>
  SetMetadata(ROLES_KEY, roles);
