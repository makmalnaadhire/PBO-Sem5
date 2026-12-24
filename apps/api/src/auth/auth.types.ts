import type { Request } from 'express';

export type UserRoleValue = 'user' | 'auditor' | 'admin';
export type AccountStatusValue = 'pending' | 'active' | 'rejected';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRoleValue;
  status: AccountStatusValue;
}

export interface AuditorProfileView {
  homeInstitutionId: string | null;
  homeInstitutionName: string | null;
  verifiedAt: Date | null;
  rejectionReason: string | null;
}

export interface AuthContext {
  sessionId: string;
  tokenHash: string;
  user: AuthUser;
  auditorProfile: AuditorProfileView | null;
}

export interface AuthenticatedRequest extends Request {
  auth?: AuthContext;
}
