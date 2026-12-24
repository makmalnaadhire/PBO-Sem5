import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  ArchiveReportInput,
  ListModerationReportsQuery,
} from './moderation.schemas.js';
import { PrismaService } from '../prisma/prisma.service.js';

const REPORT_INCLUDE = {
  institution: { select: { id: true, name: true } },
  reporter: { select: { id: true, fullName: true, email: true } },
};

const REPORT_STATUSES = [
  "submitted",
  "assigned",
  "in_review",
  "in_audit",
  "pending_monitor",
  "revision_required",
  "published",
  "rejected",
  "archived",
] as const;

export type ReportStatusCounts = Record<(typeof REPORT_STATUSES)[number], number>;

type ModerationReportRow = {
  id: string;
  description: string;
  locationDetail: string;
  status: string;
  upvoteCount: number;
  rejectionReason: string | null;
  createdAt: Date;
  updatedAt: Date;
  archivedAt: Date | null;
  institution: { id: string; name: string };
  reporter: { id: string; fullName: string; email: string };
};

function mapReport(report: ModerationReportRow) {
  return {
    id: report.id,
    description: report.description,
    locationDetail: report.locationDetail,
    status: report.status,
    upvoteCount: report.upvoteCount,
    rejectionReason: report.rejectionReason,
    createdAt: report.createdAt,
    updatedAt: report.updatedAt,
    archivedAt: report.archivedAt,
    institution: report.institution,
    reporter: report.reporter,
  };
}

@Injectable()
export class ModerationService {
  constructor(private readonly prisma: PrismaService) {}

  async getStatusCounts(): Promise<ReportStatusCounts> {
    const rows = await this.prisma.report.groupBy({
      by: ["status"],
      _count: { _all: true },
    });
    const counts = Object.fromEntries(
      REPORT_STATUSES.map((status) => [status, 0]),
    ) as ReportStatusCounts;
    for (const row of rows) {
      if (row.status in counts) {
        counts[row.status as keyof ReportStatusCounts] = row._count._all;
      }
    }
    return counts;
  }

  async listReports(query: ListModerationReportsQuery) {
    const keyword = query.q?.trim();
    const statusFilter = query.status ?? { not: 'archived' as const };

    const reports = keyword
      ? await this.prisma.report.findMany({
          where: {
            status: statusFilter,
            OR: [
              { description: { contains: keyword, mode: 'insensitive' } },
              { locationDetail: { contains: keyword, mode: 'insensitive' } },
              {
                institution: {
                  is: { name: { contains: keyword, mode: 'insensitive' } },
                },
              },
              {
                reporter: {
                  is: { fullName: { contains: keyword, mode: 'insensitive' } },
                },
              },
              {
                reporter: {
                  is: { email: { contains: keyword, mode: 'insensitive' } },
                },
              },
            ],
          },
          include: REPORT_INCLUDE,
          orderBy: { createdAt: 'desc' },
        })
      : await this.prisma.report.findMany({
          where: { status: statusFilter },
          include: REPORT_INCLUDE,
          orderBy: { createdAt: 'desc' },
        });

    return reports.map(mapReport);
  }

  async archiveReport(
    id: string,
    input: ArchiveReportInput,
    actorId: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const report = await tx.report.findUnique({
        where: { id },
        select: { id: true, status: true, institutionId: true },
      });

      if (!report) {
        throw new NotFoundException({
          code: 'REPORT_NOT_FOUND',
          message: 'Laporan tidak ditemukan.',
        });
      }

      if (report.status === 'archived') {
        throw this.notModeratable(
          'Laporan sudah berstatus Arsip dan tidak dapat diarsipkan ulang.',
        );
      }

      if (report.status === 'published' || report.status === 'rejected') {
        throw this.notModeratable(
          `Laporan berstatus ${report.status === 'published' ? 'Terbit' : 'Ditolak'} tidak dapat diarsipkan pada versi ini.`,
        );
      }

      const archivedAt = new Date();
      const previousStatus = report.status;
      const updated = await tx.report.updateMany({
        where: { id, status: previousStatus },
        data: { status: 'archived', archivedAt },
      });

      if (updated.count !== 1) {
        throw new ConflictException({
          code: 'REPORT_STATUS_CHANGED',
          message:
            'Status laporan berubah saat proses moderasi. Muat ulang daftar lalu coba lagi.',
          fieldErrors: {
            status: ['Status laporan berubah sebelum disimpan.'],
          },
        });
      }

      const moderationAction = await tx.moderationAction.create({
        data: {
          reportId: id,
          adminId: actorId,
          action: 'archive',
          previousStatus,
          reason: input.reason,
        },
        select: {
          id: true,
          action: true,
          previousStatus: true,
          reason: true,
          createdAt: true,
        },
      });

      await tx.reportStatusHistory.create({
        data: {
          reportId: id,
          fromStatus: previousStatus,
          toStatus: 'archived',
          changedBy: actorId,
          reason: input.reason,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId,
          action: 'report.archived',
          entityType: 'report',
          entityId: id,
          metadata: {
            previousStatus,
            reason: input.reason,
            institutionId: report.institutionId,
          },
        },
      });

      const archivedReport = await tx.report.findUniqueOrThrow({
        where: { id },
        include: REPORT_INCLUDE,
      });

      return {
        report: mapReport(archivedReport),
        moderationAction,
      };
    });
  }

  private notModeratable(message: string): ConflictException {
    return new ConflictException({
      code: 'REPORT_NOT_MODERATABLE',
      message,
      fieldErrors: { status: [message] },
    });
  }
}
