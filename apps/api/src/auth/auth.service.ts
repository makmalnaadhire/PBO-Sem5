import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import type {
  LoginInput,
  RegisterAuditorInput,
  RegisterUserInput,
} from './auth.schemas.js';
import type {
  AccountStatusValue,
  AuthContext,
  AuthUser,
  AuditorProfileView,
  UserRoleValue,
} from './auth.types.js';
import {
  CredentialStorageService,
} from './credential-storage.service.js';
import { sanitizeNextPath } from './next-path.util.js';
import {
  getDummyPasswordHash,
  hashPassword,
  verifyPassword,
} from './password.util.js';
import { SESSION_TTL_MS } from './session.constants.js';
import { PrismaService } from '../prisma/prisma.service.js';

interface ProfileRow {
  homeInstitutionId: string | null;
  verifiedAt: Date | null;
  rejectionReason: string | null;
  homeInstitution: { name: string } | null;
}

interface UserProfileRow {
  id: string;
  email: string;
  fullName: string;
  role: UserRoleValue;
  status: AccountStatusValue;
  auditorProfile: ProfileRow | null;
}

export interface AuthResponse {
  user: AuthUser;
  auditorProfile: AuditorProfileView | null;
  redirectTo: string;
}

export interface AuthResult extends AuthResponse {
  sessionToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly credentials: CredentialStorageService,
  ) {}

  async registerUser(input: RegisterUserInput): Promise<AuthResult> {
    await this.ensureEmailAvailable(input.email);
    const passwordHash = await hashPassword(input.password);

    let created;
    try {
      created = await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            email: input.email,
            passwordHash,
            fullName: input.fullName,
            role: 'user',
            status: 'active',
          },
        });
        await tx.auditLog.create({
          data: {
            actorId: user.id,
            action: 'user.registered',
            entityType: 'user',
            entityId: user.id,
            metadata: { role: 'user' },
          },
        });
        return user;
      });
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw this.emailTaken();
      }
      throw error;
    }

    const sessionToken = await this.createSession(created.id);
    const mapped = this.mapUser({ ...created, auditorProfile: null });
    return {
      ...mapped,
      redirectTo: this.resolveRedirect(mapped.user, input.next),
      sessionToken,
    };
  }

  async registerAuditor(
    input: RegisterAuditorInput,
    files?: Express.Multer.File[],
  ): Promise<AuthResult> {
    await this.ensureEmailAvailable(input.email);
    const homeInstitutionId = input.homeInstitutionId?.trim() || null;

    if (homeInstitutionId) {
      const institution = await this.prisma.institution.findUnique({
        where: { id: homeInstitutionId },
        select: { id: true, isActive: true },
      });
      if (!institution?.isActive) {
        throw new BadRequestException({
          code: 'INVALID_INSTITUTION',
          message: 'Institusi asal tidak valid.',
          fieldErrors: {
            homeInstitutionId: [
              'Pilih institusi aktif atau pilih auditor independen.',
            ],
          },
        });
      }
    }

    const credentials = this.credentials.validateAll(files);
    const passwordHash = await hashPassword(input.password);
    const storageKeys: string[] = [];

    try {
      for (const credential of credentials) {
        const saved = await this.credentials.save(credential);
        storageKeys.push(saved.storageKey);
      }
      const created = await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            email: input.email,
            passwordHash,
            fullName: input.fullName,
            role: 'auditor',
            status: 'pending',
          },
        });
        await tx.auditorProfile.create({
          data: {
            userId: user.id,
            homeInstitutionId,
          },
        });
        const credentialIds: string[] = [];
        for (const [index, credential] of credentials.entries()) {
          const stored = await tx.auditorCredential.create({
            data: {
              auditorUserId: user.id,
              storageKey: storageKeys[index],
              originalName: credential.originalName,
              mimeType: credential.mimeType,
              sizeBytes: credential.sizeBytes,
            },
          });
          credentialIds.push(stored.id);
        }
        await tx.auditLog.create({
          data: {
            actorId: user.id,
            action: 'auditor.registered',
            entityType: 'auditor_profile',
            entityId: user.id,
            metadata: {
              role: 'auditor',
              homeInstitutionId,
              credentialIds,
            },
          },
        });
        return user;
      });

      const sessionToken = await this.createSession(created.id);
      const fullUser = await this.findUserById(created.id);
      if (!fullUser) {
        throw new Error('Akun auditor gagal dimuat setelah registrasi.');
      }
      const mapped = this.mapUser(fullUser);
      return {
        ...mapped,
        redirectTo: '/auditor/status',
        sessionToken,
      };
    } catch (error) {
      for (const storageKey of storageKeys) {
        await this.credentials.remove(storageKey).catch(() => undefined);
      }
      if (this.isUniqueConstraintError(error)) {
        throw this.emailTaken();
      }
      throw error;
    }
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const user = await this.findUserByEmail(input.email);
    if (!user) {
      await verifyPassword(input.password, await getDummyPasswordHash());
      throw this.invalidCredentials();
    }

    const passwordValid = await verifyPassword(
      input.password,
      user.passwordHash,
    );
    if (
      !passwordValid ||
      (user.role !== 'auditor' && user.status !== 'active')
    ) {
      throw this.invalidCredentials();
    }

    await this.prisma.session.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });
    const sessionToken = await this.issueSession(user.id, {
      action: 'auth.login',
      metadata: { role: user.role, status: user.status },
    });
    const mapped = this.mapUser(user);
    return {
      ...mapped,
      redirectTo: this.resolveRedirect(mapped.user, input.next),
      sessionToken,
    };
  }

  async logout(rawToken: string | null): Promise<void> {
    if (!rawToken) {
      return;
    }

    const tokenHash = this.hashToken(rawToken);
    await this.prisma.$transaction(async (tx) => {
      const session = await tx.session.findUnique({
        where: { tokenHash },
        include: { user: { select: { role: true } } },
      });
      if (!session) {
        return;
      }

      const deleted = await tx.session.deleteMany({
        where: { id: session.id },
      });
      if (deleted.count === 0) {
        return;
      }

      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: 'auth.logout',
          entityType: 'user',
          entityId: session.userId,
          metadata: { role: session.user.role },
        },
      });
    });
  }

  async authenticateSession(token: string): Promise<AuthContext> {
    const tokenHash = this.hashToken(token);
    const session = await this.prisma.session.findUnique({
      where: { tokenHash },
      include: {
        user: {
          include: {
            auditorProfile: {
              include: {
                homeInstitution: { select: { name: true } },
              },
            },
          },
        },
      },
    });

    if (!session || session.expiresAt.getTime() <= Date.now()) {
      if (session) {
        await this.prisma.session.deleteMany({
          where: { id: session.id },
        });
      }
      throw new UnauthorizedException({
        code: 'UNAUTHENTICATED',
        message: 'Sesi Anda sudah berakhir. Silakan masuk kembali.',
      });
    }

    return {
      sessionId: session.id,
      tokenHash,
      ...this.mapUser(session.user),
    };
  }

  private async ensureEmailAvailable(email: string): Promise<void> {
    const existing = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existing) {
      throw this.emailTaken();
    }
  }

  private findUserByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email },
      include: {
        auditorProfile: {
          include: {
            homeInstitution: { select: { name: true } },
          },
        },
      },
    });
  }

  private findUserById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      include: {
        auditorProfile: {
          include: {
            homeInstitution: { select: { name: true } },
          },
        },
      },
    });
  }

  private async createSession(userId: string): Promise<string> {
    const token = randomBytes(32).toString('base64url');
    await this.prisma.session.create({
      data: {
        userId,
        tokenHash: this.hashToken(token),
        expiresAt: new Date(Date.now() + SESSION_TTL_MS),
      },
    });
    return token;
  }

  private async issueSession(
    userId: string,
    audit: { action: string; metadata: Record<string, string> },
  ): Promise<string> {
    const token = randomBytes(32).toString('base64url');
    await this.prisma.$transaction([
      this.prisma.session.create({
        data: {
          userId,
          tokenHash: this.hashToken(token),
          expiresAt: new Date(Date.now() + SESSION_TTL_MS),
        },
      }),
      this.prisma.auditLog.create({
        data: {
          actorId: userId,
          action: audit.action,
          entityType: 'user',
          entityId: userId,
          metadata: audit.metadata,
        },
      }),
    ]);
    return token;
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private mapUser(row: UserProfileRow): {
    user: AuthUser;
    auditorProfile: AuditorProfileView | null;
  } {
    return {
      user: {
        id: row.id,
        email: row.email,
        fullName: row.fullName,
        role: row.role,
        status: row.status,
      },
      auditorProfile: row.auditorProfile
        ? {
            homeInstitutionId: row.auditorProfile.homeInstitutionId,
            homeInstitutionName:
              row.auditorProfile.homeInstitution?.name ?? null,
            verifiedAt: row.auditorProfile.verifiedAt,
            rejectionReason: row.auditorProfile.rejectionReason,
          }
        : null,
    };
  }

  private resolveRedirect(user: AuthUser, next?: string): string {
    if (user.role === 'auditor' && user.status !== 'active') {
      return '/auditor/status';
    }

    const homePath =
      user.role === 'admin'
        ? '/admin'
        : user.role === 'auditor'
          ? '/auditor'
          : '/laporan-saya';

    return sanitizeNextPath(next) ?? homePath;
  }

  private isUniqueConstraintError(error: unknown): boolean {
    if (typeof error !== 'object' || error === null || !('code' in error)) {
      return false;
    }
    return error.code === 'P2002';
  }

  private emailTaken(): ConflictException {
    return new ConflictException({
      code: 'EMAIL_TAKEN',
      message:
        'Email sudah terdaftar. Silakan masuk atau gunakan email lain.',
    });
  }

  private invalidCredentials(): UnauthorizedException {
    return new UnauthorizedException({
      code: 'INVALID_CREDENTIALS',
      message: 'Email atau kata sandi salah.',
    });
  }
}
