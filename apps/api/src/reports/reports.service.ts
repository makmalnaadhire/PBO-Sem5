import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { CreateReportInput } from './report.schemas.js';
import {
  ReportMediaStorageService,
  type SavedReportMedia,
} from './report-media-storage.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { summarizeScoreSnapshot } from '../audits/scoring.util.js';

const REPORT_MEDIA_SELECT = {
  id: true,
  originalName: true,
  mimeType: true,
  sizeBytes: true,
  sortOrder: true,
};

const USER_REPORT_SELECT = {
  id: true,
  description: true,
  locationDetail: true,
  status: true,
  upvoteCount: true,
  rejectionReason: true,
  createdAt: true,
  updatedAt: true,
  archivedAt: true,
  institution: { select: { id: true, name: true, slug: true } },
  media: {
    select: REPORT_MEDIA_SELECT,
    orderBy: { sortOrder: 'asc' as const },
  },
};

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mediaStorage: ReportMediaStorageService,
  ) {}

  async createReport(
    input: CreateReportInput,
    files: Express.Multer.File[] | undefined,
    reporterId: string,
  ) {
    const institution = await this.prisma.institution.findUnique({
      where: { id: input.institutionId },
      select: { id: true, isActive: true },
    });
    if (!institution?.isActive) {
      throw new BadRequestException({
        code: 'INVALID_INSTITUTION',
        message: 'Institusi tidak ditemukan atau nonaktif.',
        fieldErrors: {
          institutionId: ['Pilih institusi aktif dari daftar.'],
        },
      });
    }

    const validatedMedia = this.mediaStorage.validateMany(files);
    const savedMedia = await this.mediaStorage.saveAll(validatedMedia);

    try {
      const report = await this.prisma.$transaction(async (tx) => {
        const created = await tx.report.create({
          data: {
            institutionId: input.institutionId,
            reporterId,
            description: input.description,
            locationDetail: input.locationDetail,
            status: 'submitted',
          },
          select: {
            id: true,
            description: true,
            locationDetail: true,
            status: true,
            upvoteCount: true,
            createdAt: true,
            institution: { select: { id: true, name: true, slug: true } },
          },
        });

        await tx.reportMedia.createMany({
          data: savedMedia.map((item: SavedReportMedia) => ({
            reportId: created.id,
            storageKey: item.storageKey,
            originalName: item.originalName,
            mimeType: item.mimeType,
            sizeBytes: item.sizeBytes,
            sortOrder: item.sortOrder,
          })),
        });

        await tx.reportStatusHistory.create({
          data: {
            reportId: created.id,
            fromStatus: null,
            toStatus: 'submitted',
            changedBy: reporterId,
            reason: null,
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: reporterId,
            action: 'report.created',
            entityType: 'report',
            entityId: created.id,
            metadata: {
              institutionId: input.institutionId,
              mediaCount: savedMedia.length,
            },
          },
        });

        return created;
      });

      const savedWithMedia = await this.prisma.report.findUniqueOrThrow({
        where: { id: report.id },
        select: USER_REPORT_SELECT,
      });
      return this.mapUserReport(savedWithMedia, null);
    } catch (error) {
      await this.mediaStorage.removeMany(
        savedMedia.map((item) => item.storageKey),
      );
      throw error;
    }
  }

  async toggleUpvote(reportId: string, userId: string) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const report = await tx.report.findUnique({
          where: { id: reportId },
          select: { id: true, status: true, reporterId: true },
        });
        if (!report) {
          throw new NotFoundException({
            code: 'REPORT_NOT_FOUND',
            message: 'Laporan tidak ditemukan.',
          });
        }
        if (report.reporterId === userId) {
          throw new ForbiddenException({
            code: 'SELF_UPVOTE_FORBIDDEN',
            message: 'Anda tidak dapat mendukung laporan milik sendiri.',
          });
        }
        if (report.status !== 'submitted') {
          throw new ConflictException({
            code: 'UPVOTE_CLOSED',
            message:
              'Dukungan ditutup karena laporan sudah tidak berstatus Terkirim.',
          });
        }

        const existing = await tx.reportUpvote.findUnique({
          where: { userId_reportId: { userId, reportId } },
          select: { userId: true },
        });

        if (existing) {
          await tx.reportUpvote.delete({
            where: { userId_reportId: { userId, reportId } },
          });
          const updated = await tx.report.update({
            where: { id: reportId },
            data: { upvoteCount: { decrement: 1 } },
            select: { upvoteCount: true },
          });
          return { voted: false, upvoteCount: updated.upvoteCount };
        }

        await tx.reportUpvote.create({ data: { userId, reportId } });
        const updated = await tx.report.update({
          where: { id: reportId },
          data: { upvoteCount: { increment: 1 } },
          select: { upvoteCount: true },
        });
        return { voted: true, upvoteCount: updated.upvoteCount };
      });
    } catch (error) {
      if (this.isPrismaError(error, 'P2002')) {
        const current = await this.prisma.report.findUnique({
          where: { id: reportId },
          select: { upvoteCount: true },
        });
        return { voted: true, upvoteCount: current?.upvoteCount ?? 0 };
      }
      if (this.isPrismaError(error, 'P2025')) {
        const current = await this.prisma.report.findUnique({
          where: { id: reportId },
          select: { upvoteCount: true },
        });
        return { voted: false, upvoteCount: current?.upvoteCount ?? 0 };
      }
      throw error;
    }
  }

  async listForUser(userId: string) {
    const reports = await this.prisma.report.findMany({
      where: { reporterId: userId },
      select: {
        id: true,
        description: true,
        locationDetail: true,
        status: true,
        upvoteCount: true,
        rejectionReason: true,
        createdAt: true,
        updatedAt: true,
        archivedAt: true,
        institution: { select: { id: true, name: true, slug: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });
    return reports;
  }

  async findOneForUser(reportId: string, userId: string) {
    const report = await this.prisma.report.findFirst({
      where: { id: reportId, reporterId: userId },
      select: {
        ...USER_REPORT_SELECT,
        statusHistory: {
          select: {
            id: true,
            fromStatus: true,
            toStatus: true,
            reason: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'asc' },
        },
        moderationActions: {
          select: {
            id: true,
            action: true,
            reason: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });
    if (!report) {
      throw new NotFoundException({
        code: 'REPORT_NOT_FOUND',
        message: 'Laporan tidak ditemukan.',
      });
    }
      return this.mapUserReport(report, report.moderationActions[0] ?? null);
  }

  async findPublishedReport(reportId: string) {
    const report = await this.prisma.report.findUnique({
      where: { id: reportId },
      select: {
        id: true,
        description: true,
        locationDetail: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        institution: {
          select: { id: true, name: true, slug: true, address: true, city: true },
        },
        audit: {
          select: {
            scoreSnapshot: {
              select: {
                id: true,
                totalScore: true,
                computedScore: true,
                criticalIndicatorIds: true,
                publishedAt: true,
                templateVersion: { select: { versionNumber: true } },
                items: {
                  select: {
                    indicatorId: true,
                    zoneName: true,
                    indicatorName: true,
                    score: true,
                    weight: true,
                    finding: true,
                  },
                  orderBy: [
                    { zoneSortOrder: 'asc' },
                    { indicatorSortOrder: 'asc' },
                  ],
                },
              },
            },
          },
        },
      },
    });
    if (
      !report ||
      report.status !== 'published' ||
      !report.audit?.scoreSnapshot
    ) {
      throw new NotFoundException({
        code: 'REPORT_NOT_FOUND',
        message: 'Laporan resmi tidak ditemukan atau belum dipublikasikan.',
      });
    }
    const snapshot = report.audit.scoreSnapshot;
    const scoreSummary = summarizeScoreSnapshot(
      snapshot.computedScore === null ? null : Number(snapshot.computedScore),
      Number(snapshot.totalScore),
      snapshot.criticalIndicatorIds,
      snapshot.items.map((item) => ({
        indicatorId: item.indicatorId,
        indicatorName: item.indicatorName,
        score: Number(item.score),
      })),
    );
    return {
      report: {
        id: report.id,
        description: report.description,
        locationDetail: report.locationDetail,
        status: report.status,
        createdAt: report.createdAt,
        updatedAt: report.updatedAt,
        institution: report.institution,
        score: {
          snapshotId: snapshot.id,
          totalScore: Number(snapshot.totalScore),
          computedScore: scoreSummary.computedScore,
          capped: scoreSummary.capped,
          capReason: scoreSummary.capReason,
          criticalIndicators: scoreSummary.criticalCauses,
          publishedAt: snapshot.publishedAt,
          templateVersionNumber: snapshot.templateVersion.versionNumber,
          items: snapshot.items.map((item) => ({
            indicatorId: item.indicatorId,
            zoneName: item.zoneName,
            indicatorName: item.indicatorName,
            score: Number(item.score),
            weight: Number(item.weight),
            finding: item.finding,
          })),
        },
      },
    };
  }

  async getOwnMedia(reportId: string, mediaId: string, userId: string) {
    const report = await this.prisma.report.findFirst({
      where: { id: reportId, reporterId: userId },
      select: { id: true },
    });
    if (!report) {
      throw new NotFoundException({
        code: 'REPORT_MEDIA_NOT_FOUND',
        message: 'Bukti laporan tidak ditemukan.',
      });
    }
    return this.loadMedia(reportId, mediaId);
  }

  async getMediaForAdmin(
    reportId: string,
    mediaId: string,
    actorId: string,
  ) {
    const media = await this.loadMedia(reportId, mediaId);
    await this.prisma.auditLog.create({
      data: {
        actorId,
        action: 'report.media.viewed',
        entityType: 'report',
        entityId: reportId,
        metadata: { mediaId, originalName: media.originalName },
      },
    });
    return media;
  }

  private async loadMedia(reportId: string, mediaId: string) {
    const media = await this.prisma.reportMedia.findFirst({
      where: { id: mediaId, reportId },
      select: {
        storageKey: true,
        originalName: true,
        mimeType: true,
        sizeBytes: true,
      },
    });
    if (!media) {
      throw new NotFoundException({
        code: 'REPORT_MEDIA_NOT_FOUND',
        message: 'Bukti laporan tidak ditemukan.',
      });
    }
    const buffer = await this.mediaStorage.read(media.storageKey);
    return {
      buffer,
      originalName: media.originalName,
      mimeType: media.mimeType,
      sizeBytes: media.sizeBytes,
    };
  }

  private mapUserReport(
    report: {
      id: string;
      description: string;
      locationDetail: string;
      status: string;
      upvoteCount: number;
      rejectionReason: string | null;
      createdAt: Date;
      updatedAt: Date;
      archivedAt: Date | null;
      institution: { id: string; name: string; slug: string };
      media: Array<{
        id: string;
        originalName: string;
        mimeType: string;
        sizeBytes: number;
        sortOrder: number;
      }>;
      statusHistory?: Array<{
        id: string;
        fromStatus: string | null;
        toStatus: string;
        reason: string | null;
        createdAt: Date;
      }>;
    },
    moderationAction: {
      id: string;
      action: string;
      reason: string;
      createdAt: Date;
    } | null,
  ) {
    return {
      report: {
        id: report.id,
        description: report.description,
        locationDetail: report.locationDetail,
        status: report.status,
        upvoteCount: report.upvoteCount,
        rejectionReason: report.rejectionReason,
        moderationReason: moderationAction?.reason ?? null,
        createdAt: report.createdAt,
        updatedAt: report.updatedAt,
        archivedAt: report.archivedAt,
        institution: report.institution,
        media: report.media.map((item) => ({
          id: item.id,
          originalName: item.originalName,
          mimeType: item.mimeType,
          sizeBytes: item.sizeBytes,
          sortOrder: item.sortOrder,
          url: `/api/me/reports/${report.id}/media/${item.id}`,
        })),
        timeline: (report.statusHistory ?? []).map((entry) => ({
          ...entry,
          reason:
            entry.toStatus === 'rejected' || entry.toStatus === 'archived'
              ? entry.reason
              : null,
        })),
        officialReportUrl:
          report.status === 'published' ? `/laporan/${report.id}` : null,
        institutionUrl: `/institusi/${report.institution.slug}`,
      },
    };
  }

  private isPrismaError(error: unknown, code: string): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === code
    );
  }
}
