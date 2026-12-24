import { SetMetadata } from '@nestjs/common';

export const ACTIVE_ACCOUNT_KEY = 'edutrax_active_account';

export const RequireActiveAccount = () =>
  SetMetadata(ACTIVE_ACCOUNT_KEY, true);
