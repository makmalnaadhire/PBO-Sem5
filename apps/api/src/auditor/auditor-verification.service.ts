import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AccountStatus, UserRole } from '../generated/prisma/enums.js';
import {
  CredentialStorageService,
} from '../auth/credential-storage.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  ListAuditorsQuery,
  VerifyAuditorInput,
} from './auditor-verification.schemas.js';

interface AuditorRow {
  id: string;
  email: string;
  fullName: string;
  status: AccountStatus;
  role: UserRole;
  createdAt: Date;
  auditorProfile: {
    homeInstitutionId: string | null;
    verifiedAt: Date | null;
    rejectionReason: string | null;
    homeInstitution: { id: string; name: string } | null;
    credentials: Array<{
      id: string;
      originalName: string;
      mimeType: string;
      sizeBytes: number;
      uploadedAt: Date;
    }>;
  } | null;
}

const AUDITOR_INCLUDE = {
  auditorProfile: {
    include: {
      homeInstitution: { select: { id: true, name: true } },
      credentials: {
        select: {
          id: true,
          originalName: true,
          mimeType: true,
          sizeBytes: true,
          uploadedAt: true,
        },
        orderBy: { uploadedAt: 'asc' as const },
      },
    },
  },
};

function mapAuditor(row: AuditorRow) {
  return {
    userId: row.id,
    fullName: row.fullName,
    email: row.email,
    status: row.status,
    createdAt: row.createdAt,
    homeInstitution: row.auditorProfile?.homeInstitution ?? null,
    verifiedAt: row.auditorProfile?.verifiedAt ?? null,
    rejectionReason: row.auditorProfile?.rejectionReason ?? null,
    credentials: row.auditorProfile?.credentials ?? [],
  };
}

@Injectable()
export class AuditorVerificationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly credentials: CredentialStorageService,
  ) {}

  async listAuditors(query: ListAuditorsQuery) {
    const status =
      !query.status
        ? 'pending'
        : query.status === 'all'
          ? undefined
          : query.status;
    const rows = await this.prisma.user.findMany({
      where: {
        role: 'auditor',
        ...(status ? { status } : {}),
      },
      include: AUDITOR_INCLUDE,
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(mapAuditor);
  }

  async verifyAuditor(
    userId: string,
    input: VerifyAuditorInput,
    actorId: string,
  ) {
    const target = await this.prisma.user.findUnique({
      where: { id: userId },
      include: AUDITOR_INCLUDE,
    });
    if (!target || target.role !== 'auditor' || !target.auditorProfile) {
      throw new NotFoundException({
        code: 'AUDITOR_NOT_FOUND',
        message: 'Pengajuan auditor tidak ditemukan.',
      });
    }
    if (target.status !== 'pending') {
      throw new ConflictException({
        code: 'AUDITOR_NOT_PENDING',
        message:
          'Hanya pengajuan auditor berstatus pending yang dapat diverifikasi.',
      });
    }

    let finalHomeInstitutionId = target.auditorProfile.homeInstitutionId;
    const rawHome = input.homeInstitutionId;
    if (rawHome !== undefined) {
      const normalizedHome = rawHome?.trim();
      if (!normalizedHome) {
        finalHomeInstitutionId = null;
      } else {
        const institution = await this.prisma.institution.findFirst({
          where: { id: normalizedHome, isActive: true },
          select: { id: true },
        });
        if (!institution) {
          throw new BadRequestException({
            code: 'INVALID_HOME_INSTITUTION',
            message: 'Institusi asal tidak valid atau nonaktif.',
            fieldErrors: {
              homeInstitutionId: [
                'Pilih institusi aktif atau kosongkan untuk auditor independen.',
              ],
            },
          });
        }
        finalHomeInstitutionId = institution.id;
      }
    }

    const now = new Date();
    if (input.action === 'approve') {
      await this.prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: userId },
          data: { status: 'active' },
        });
        await tx.auditorProfile.update({
          where: { userId },
          data: {
            homeInstitutionId: finalHomeInstitutionId,
            verifiedBy: actorId,
            verifiedAt: now,
            rejectionReason: null,
          },
        });
        await tx.auditLog.create({
          data: {
            actorId,
            action: 'auditor.verified',
            entityType: 'auditor_profile',
            entityId: userId,
            metadata: {
              decision: 'approved',
              homeInstitutionId: finalHomeInstitutionId,
            },
          },
        });
      });
    } else {
      const reason = input.rejectionReason?.trim() ?? '';
      await this.prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: userId },
          data: { status: 'rejected' },
        });
        await tx.auditorProfile.update({
          where: { userId },
          data: {
            homeInstitutionId: finalHomeInstitutionId,
            verifiedBy: actorId,
            verifiedAt: now,
            rejectionReason: reason,
          },
        });
        await tx.auditLog.create({
          data: {
            actorId,
            action: 'auditor.rejected',
            entityType: 'auditor_profile',
            entityId: userId,
            metadata: {
              decision: 'rejected',
              reason,
              homeInstitutionId: finalHomeInstitutionId,
            },
          },
        });
      });
    }

    const updated = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: AUDITOR_INCLUDE,
    });
    return mapAuditor(updated);
  }

  async getCredentialForAdmin(
    userId: string,
    credentialId: string,
    actorId: string,
  ) {
    const credential = await this.prisma.auditorCredential.findFirst({
      where: { id: credentialId, auditorUserId: userId },
      select: {
        id: true,
        auditorUserId: true,
        storageKey: true,
        originalName: true,
        mimeType: true,
      },
    });
    if (!credential) {
      throw new NotFoundException({
        code: 'CREDENTIAL_NOT_FOUND',
        message: 'Dokumen kredensial tidak ditemukan.',
      });
    }
    const buffer = await this.credentials.read(credential.storageKey);
    await this.prisma.auditLog.create({
      data: {
        actorId,
        action: 'auditor.credential.viewed',
        entityType: 'auditor_credential',
        entityId: credential.id,
        metadata: {
          auditorUserId: credential.auditorUserId,
          originalName: credential.originalName,
        },
      },
    });
    return {
      buffer,
      originalName: credential.originalName,
      mimeType: credential.mimeType,
    };
  }

  async getCredentialForOwner(credentialId: string, userId: string) {
    const credential = await this.prisma.auditorCredential.findUnique({
      where: { id: credentialId },
      select: {
        id: true,
        auditorUserId: true,
        storageKey: true,
        originalName: true,
        mimeType: true,
      },
    });
    if (!credential) {
      throw new NotFoundException({
        code: 'CREDENTIAL_NOT_FOUND',
        message: 'Dokumen kredensial tidak ditemukan.',
      });
    }
    if (credential.auditorUserId !== userId) {
      throw new ForbiddenException({
        code: 'CREDENTIAL_ACCESS_DENIED',
        message: 'Anda tidak memiliki akses ke dokumen kredensial ini.',
      });
    }
    const buffer = await this.credentials.read(credential.storageKey);
    await this.prisma.auditLog.create({
      data: {
        actorId: userId,
        action: 'auditor.credential.viewed',
        entityType: 'auditor_credential',
        entityId: credential.id,
        metadata: {
          auditorUserId: credential.auditorUserId,
          originalName: credential.originalName,
          access: 'owner',
        },
      },
    });
    return {
      buffer,
      originalName: credential.originalName,
      mimeType: credential.mimeType,
    };
  }
}
