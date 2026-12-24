import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ReportMediaStorageService } from '../reports/report-media-storage.service.js';
import type {
  AssignAuditInput,
  MonitorDecisionInput,
  MonitorNoteInput,
  ReviewTaskInput,
  StagePayloadInput,
} from './audit.schemas.js';
import { latestStageCompletion } from './audit-date.util.js';
import {
  buildScoreCapReason,
  calculateFinalScore,
  roundScore,
  summarizeScoreSnapshot,
} from './scoring.util.js';
import type { CriticalScoreCause } from './scoring.util.js';

const AUDIT_SUMMARY_INCLUDE = {
  report: {
    select: {
      id: true,
      status: true,
      description: true,
      upvoteCount: true,
      createdAt: true,
    },
  },
  institution: { select: { id: true, name: true, slug: true } },
  leadAuditor: { include: { user: { select: { fullName: true } } } },
  monitorAuditor: { include: { user: { select: { fullName: true } } } },
  templateVersion: { select: { id: true, versionNumber: true } },
  scoreSnapshot: {
    select: { id: true, totalScore: true, publishedAt: true },
  },
} satisfies Prisma.AuditInclude;

type AuditSummaryRow = Prisma.AuditGetPayload<{
  include: typeof AUDIT_SUMMARY_INCLUDE;
}>;

function mapAuditSummary(row: AuditSummaryRow) {
  return {
    id: row.id,
    reportId: row.reportId,
    monitorRequired: row.monitorRequired,
    templateVersionId: row.templateVersionId,
    templateVersionNumber: row.templateVersion.versionNumber,
    createdAt: row.createdAt,
    startedAt: row.startedAt,
    completedAt: row.completedAt,
    monitorApprovedAt: row.monitorApprovedAt,
    revisionCount: row.revisionCount,
    report: row.report,
    institution: row.institution,
    leadAuditor: {
      userId: row.leadAuditorId,
      fullName: row.leadAuditor.user.fullName,
    },
    monitorAuditor: row.monitorAuditor
      ? {
          userId: row.monitorAuditorId,
          fullName: row.monitorAuditor.user.fullName,
        }
      : null,
    scoreSnapshot: row.scoreSnapshot
      ? {
          id: row.scoreSnapshot.id,
          totalScore: Number(row.scoreSnapshot.totalScore),
          publishedAt: row.scoreSnapshot.publishedAt,
        }
      : null,
  };
}

interface PublishableAudit {
  id: string;
  institutionId: string;
  templateVersionId: string;
}

function configuredStages(weights: Array<{ stage: number }>): number[] {
  return Array.from(new Set(weights.map((weight) => weight.stage))).sort(
    (left, right) => left - right,
  );
}

function allStagesComplete(
  requiredStages: number[],
  completedStages: Iterable<number>,
): boolean {
  const completed = new Set(completedStages);
  return (
    requiredStages.length > 0 &&
    requiredStages.every((stage) => completed.has(stage))
  );
}

@Injectable()
export class AuditsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mediaStorage: ReportMediaStorageService,
  ) {}

  async getAdminOverview() {
    const [queue, auditors, activeTemplate, audits] = await Promise.all([
      this.prisma.report.findMany({
        where: { status: 'submitted' },
        select: {
          id: true,
          description: true,
          locationDetail: true,
          status: true,
          upvoteCount: true,
          createdAt: true,
          updatedAt: true,
          institution: { select: { id: true, name: true, slug: true } },
        },
        orderBy: [{ upvoteCount: 'desc' }, { createdAt: 'asc' }],
      }),
      this.prisma.user.findMany({
        where: { role: 'auditor', status: 'active' },
        select: {
          id: true,
          fullName: true,
          email: true,
          auditorProfile: {
            select: { homeInstitution: { select: { id: true, name: true } } },
          },
        },
        orderBy: { fullName: 'asc' },
      }),
      this.prisma.checklistTemplateVersion.findFirst({
        where: { status: 'active' },
        select: {
          id: true,
          versionNumber: true,
          activatedAt: true,
          _count: { select: { weights: true } },
        },
      }),
      this.prisma.audit.findMany({
        include: AUDIT_SUMMARY_INCLUDE,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      queue,
      auditors: auditors.map((auditor) => ({
        userId: auditor.id,
        fullName: auditor.fullName,
        email: auditor.email,
        homeInstitution: auditor.auditorProfile?.homeInstitution ?? null,
      })),
      activeTemplate: activeTemplate
        ? {
            id: activeTemplate.id,
            versionNumber: activeTemplate.versionNumber,
            activatedAt: activeTemplate.activatedAt,
            itemCount: activeTemplate._count.weights,
          }
        : null,
      audits: audits.map(mapAuditSummary),
    };
  }

  async assignAudit(input: AssignAuditInput, actorId: string) {
    try {
      const row = await this.prisma.$transaction(async (tx) => {
        const report = await tx.report.findUnique({
          where: { id: input.reportId },
          select: { id: true, institutionId: true, status: true },
        });
        if (!report) {
          throw new NotFoundException({
            code: 'REPORT_NOT_FOUND',
            message: 'Laporan tidak ditemukan.',
          });
        }
        if (report.status !== 'submitted') {
          throw this.reportNotAssignable();
        }

        const template = await tx.checklistTemplateVersion.findFirst({
          where: { status: 'active' },
          select: { id: true, versionNumber: true },
        });
        if (!template) {
          throw new ConflictException({
            code: 'NO_ACTIVE_TEMPLATE',
            message:
              'Belum ada versi template aktif. Terbitkan master audit terlebih dahulu.',
          });
        }

        const lead = await tx.user.findFirst({
          where: {
            id: input.leadAuditorId,
            role: 'auditor',
            status: 'active',
          },
          select: {
            id: true,
            auditorProfile: {
              select: { homeInstitutionId: true },
            },
          },
        });
        if (!lead || !lead.auditorProfile) {
          throw new BadRequestException({
            code: 'INVALID_LEAD_AUDITOR',
            message: 'Lead auditor harus auditor aktif.',
            fieldErrors: {
              leadAuditorId: ['Pilih auditor aktif dari daftar.'],
            },
          });
        }

        const leadHome = lead.auditorProfile.homeInstitutionId;
        const selfAudit = leadHome !== null && leadHome === report.institutionId;
        const monitorId = input.monitorAuditorId?.trim() || null;

        if (selfAudit) {
          if (!monitorId) {
            throw new BadRequestException({
              code: 'MONITOR_REQUIRED',
              message:
                'Lead terafiliasi dengan institusi audit. Monitor eksternal wajib dipilih.',
              fieldErrors: {
                monitorAuditorId: [
                  'Pilih monitor eksternal untuk self-audit.',
                ],
              },
            });
          }
          if (monitorId === lead.id) {
            throw new BadRequestException({
              code: 'INVALID_MONITOR_AUDITOR',
              message: 'Monitor harus auditor aktif yang berbeda dari lead.',
              fieldErrors: {
                monitorAuditorId: ['Monitor tidak boleh sama dengan lead.'],
              },
            });
          }
          const monitor = await tx.user.findFirst({
            where: {
              id: monitorId,
              role: 'auditor',
              status: 'active',
            },
            select: {
              id: true,
              auditorProfile: { select: { homeInstitutionId: true } },
            },
          });
          if (!monitor || !monitor.auditorProfile) {
            throw new BadRequestException({
              code: 'INVALID_MONITOR_AUDITOR',
              message: 'Monitor harus auditor aktif.',
              fieldErrors: {
                monitorAuditorId: ['Pilih monitor auditor aktif.'],
              },
            });
          }
          if (
            monitor.auditorProfile.homeInstitutionId !== null &&
            monitor.auditorProfile.homeInstitutionId === report.institutionId
          ) {
            throw new BadRequestException({
              code: 'INVALID_MONITOR_AUDITOR',
              message:
                'Monitor tidak boleh terafiliasi dengan institusi yang diaudit.',
              fieldErrors: {
                monitorAuditorId: [
                  'Monitor harus auditor eksternal, bukan dari institusi audit.',
                ],
              },
            });
          }
        } else if (monitorId) {
          throw new BadRequestException({
            code: 'MONITOR_NOT_ALLOWED',
            message: 'Monitor hanya diperlukan jika lead terafiliasi dengan institusi yang diaudit.',
            fieldErrors: {
              monitorAuditorId: [
                'Kosongkan monitor karena lead bukan dari institusi audit.',
              ],
            },
          });
        }

        const changed = await tx.report.updateMany({
          where: { id: report.id, status: 'submitted' },
          data: { status: 'assigned' },
        });
        if (changed.count !== 1) {
          throw this.reportNotAssignable();
        }

        const audit = await tx.audit.create({
          data: {
            reportId: report.id,
            institutionId: report.institutionId,
            leadAuditorId: lead.id,
            monitorAuditorId: selfAudit ? monitorId : null,
            monitorRequired: selfAudit,
            templateVersionId: template.id,
          },
        });

        await tx.reportStatusHistory.create({
          data: {
            reportId: report.id,
            fromStatus: 'submitted',
            toStatus: 'assigned',
            changedBy: actorId,
            reason: null,
          },
        });

        await tx.auditLog.create({
          data: {
            actorId,
            action: 'audit.assigned',
            entityType: 'audit',
            entityId: audit.id,
            metadata: {
              reportId: report.id,
              leadAuditorId: lead.id,
              monitorAuditorId: selfAudit ? monitorId : null,
              monitorRequired: selfAudit,
              templateVersionId: template.id,
              templateVersionNumber: template.versionNumber,
            },
          },
        });

        return tx.audit.findUniqueOrThrow({
          where: { id: audit.id },
          include: AUDIT_SUMMARY_INCLUDE,
        });
      });
      return mapAuditSummary(row);
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof ConflictException || error instanceof NotFoundException) {
        throw error;
      }
      if (this.isPrismaError(error, 'P2002')) {
        throw new ConflictException({
          code: 'REPORT_ALREADY_ASSIGNED',
          message:
            'Laporan sudah ditugaskan. Muat ulang antrean untuk melihat status terbaru.',
        });
      }
      throw error;
    }
  }

  async listTasksForAuditor(userId: string) {
    const audits = await this.prisma.audit.findMany({
      where: {
        OR: [{ leadAuditorId: userId }, { monitorAuditorId: userId }],
        report: {
          status: {
            in: [
              'assigned',
              'in_review',
              'in_audit',
              'pending_monitor',
              'revision_required',
              'published',
            ],
          },
        },
      },
      select: {
        id: true,
        reportId: true,
        leadAuditorId: true,
        monitorAuditorId: true,
        monitorRequired: true,
        templateVersionId: true,
        startedAt: true,
        completedAt: true,
        monitorApprovedAt: true,
        revisionCount: true,
        createdAt: true,
        report: {
          select: {
            id: true,
            status: true,
            description: true,
            locationDetail: true,
            upvoteCount: true,
            createdAt: true,
            updatedAt: true,
          },
        },
        institution: { select: { id: true, name: true, slug: true } },
        templateVersion: {
          select: {
            versionNumber: true,
            weights: { select: { stage: true } },
          },
        },
        stageResults: { select: { stage: true, completedAt: true } },
        scoreSnapshot: { select: { totalScore: true, publishedAt: true } },
      },
      orderBy: [{ createdAt: 'asc' }],
    });

    return audits
      .map((audit) => ({
        id: audit.id,
        role:
          audit.leadAuditorId === userId
            ? 'lead'
            : audit.monitorAuditorId === userId
              ? 'monitor'
              : null,
        reportId: audit.reportId,
        reportStatus: audit.report.status,
        reportDescription: audit.report.description,
        reportLocation: audit.report.locationDetail,
        upvoteCount: audit.report.upvoteCount,
        reportCreatedAt: audit.report.createdAt,
        reportUpdatedAt: audit.report.updatedAt,
        institution: audit.institution,
        templateVersionNumber: audit.templateVersion.versionNumber,
        monitorRequired: audit.monitorRequired,
        revisionCount: audit.revisionCount,
        createdAt: audit.createdAt,
        startedAt: audit.startedAt,
        completedAt: audit.completedAt
          ? (latestStageCompletion(
              audit.stageResults,
              configuredStages(audit.templateVersion.weights),
            ) ?? audit.completedAt)
          : null,
        monitorApprovedAt: audit.monitorApprovedAt,
        publishedScore: audit.scoreSnapshot
          ? Number(audit.scoreSnapshot.totalScore)
          : null,
        publishedAt: audit.scoreSnapshot?.publishedAt ?? null,
      }))
      .sort(
        (left, right) =>
          right.upvoteCount - left.upvoteCount ||
          left.createdAt.getTime() - right.createdAt.getTime(),
      );
  }

  async getTaskForAuditor(taskId: string, userId: string) {
    const audit = await this.prisma.audit.findUnique({
      where: { id: taskId },
      select: {
        id: true,
        reportId: true,
        leadAuditorId: true,
        monitorAuditorId: true,
        monitorRequired: true,
        startedAt: true,
        completedAt: true,
        monitorApprovedAt: true,
        revisionCount: true,
        createdAt: true,
        updatedAt: true,
        report: {
          select: {
            id: true,
            description: true,
            locationDetail: true,
            status: true,
            upvoteCount: true,
            rejectionReason: true,
            createdAt: true,
            updatedAt: true,
            statusHistory: {
              where: { toStatus: 'revision_required' },
              select: { id: true, reason: true, createdAt: true },
              orderBy: { createdAt: 'desc' },
            },
            media: {
              select: {
                id: true,
                originalName: true,
                mimeType: true,
                sizeBytes: true,
                sortOrder: true,
              },
              orderBy: { sortOrder: 'asc' },
            },
          },
        },
        institution: {
          select: { id: true, name: true, slug: true, address: true, city: true },
        },
        leadAuditor: {
          include: { user: { select: { fullName: true } } },
        },
        monitorAuditor: {
          include: { user: { select: { fullName: true } } },
        },
        templateVersion: {
          select: {
            id: true,
            versionNumber: true,
            notes: true,
            weights: {
              select: {
                indicatorId: true,
                zoneName: true,
                zoneDescription: true,
                zoneSortOrder: true,
                indicatorName: true,
                indicatorDescription: true,
                indicatorSortOrder: true,
                indicatorCritical: true,
                stage: true,
                weight: true,
              },
              orderBy: [
                { stage: 'asc' },
                { zoneSortOrder: 'asc' },
                { indicatorSortOrder: 'asc' },
              ],
            },
          },
        },
        stageResults: {
          select: { stage: true, completedAt: true },
          orderBy: { stage: 'asc' },
        },
        checklistEntries: {
          select: {
            indicatorId: true,
            stage: true,
            valueNumeric: true,
            finding: true,
            updatedAt: true,
          },
        },
        monitorNotes: {
          select: {
            id: true,
            note: true,
            createdAt: true,
            author: { select: { id: true, fullName: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
        scoreSnapshot: {
          select: {
            id: true,
            totalScore: true,
            computedScore: true,
            criticalIndicatorIds: true,
            publishedAt: true,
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
    });

    if (!audit) {
      throw new NotFoundException({
        code: 'AUDIT_NOT_FOUND',
        message: 'Tugas audit tidak ditemukan.',
      });
    }
    const role =
      audit.leadAuditorId === userId
        ? 'lead'
        : audit.monitorAuditorId === userId
          ? 'monitor'
          : null;
    if (!role) {
      throw new ForbiddenException({
        code: 'AUDIT_ACCESS_DENIED',
        message: 'Anda tidak ditugaskan pada audit ini.',
      });
    }
    if (audit.report.status === 'archived') {
      throw new ForbiddenException({
        code: 'REPORT_ARCHIVED',
        message:
          'Laporan sudah diarsipkan. Akses ke laporan, bukti, dan audit dicabut.',
      });
    }

    const stageByNumber = new Map(
      audit.stageResults.map((result) => [result.stage, result]),
    );
    const requiredStages = configuredStages(audit.templateVersion.weights);
    const auditCompletedAt = audit.completedAt
      ? (latestStageCompletion(audit.stageResults, requiredStages) ??
        audit.completedAt)
      : null;
    const entryByIndicator = new Map(
      audit.checklistEntries.map((entry) => [entry.indicatorId, entry]),
    );
    const previewItems = audit.templateVersion.weights.flatMap((weight) => {
      const entry = entryByIndicator.get(weight.indicatorId);
      if (!entry || entry.valueNumeric === null) {
        return [];
      }
      return [
        {
          indicatorId: weight.indicatorId,
          indicatorName: weight.indicatorName,
          isCritical: weight.indicatorCritical,
          weight: Number(weight.weight),
          score: Number(entry.valueNumeric),
        },
      ];
    });
    const previewWeight = roundScore(
      previewItems.reduce((total, item) => total + item.weight, 0),
    );
    const previewCalculation =
      previewItems.length > 0 && previewWeight > 0
        ? calculateFinalScore(previewItems)
        : null;
    const scorePreview = previewCalculation
      ? {
          computedScore: previewCalculation.computedScore,
          finalScore: previewCalculation.finalScore,
          capped: previewCalculation.capped,
          criticalIndicators: previewCalculation.criticalCauses,
          capReason: buildScoreCapReason(
            previewCalculation.computedScore,
            previewCalculation.finalScore,
            previewCalculation.criticalCauses,
          ),
        }
      : {
          computedScore: null,
          finalScore: null,
          capped: false,
          criticalIndicators: [] as CriticalScoreCause[],
          capReason: null,
        };
    const snapshotItems = audit.scoreSnapshot
      ? audit.scoreSnapshot.items.map((item) => ({
          indicatorId: item.indicatorId,
          indicatorName: item.indicatorName,
          score: Number(item.score),
        }))
      : [];
    const snapshotSummary = audit.scoreSnapshot
      ? summarizeScoreSnapshot(
          audit.scoreSnapshot.computedScore === null
            ? null
            : Number(audit.scoreSnapshot.computedScore),
          Number(audit.scoreSnapshot.totalScore),
          audit.scoreSnapshot.criticalIndicatorIds,
          snapshotItems,
        )
      : null;
    return {
      task: {
        id: audit.id,
        role,
        reportId: audit.reportId,
        monitorRequired: audit.monitorRequired,
        startedAt: audit.startedAt,
        completedAt: auditCompletedAt,
        monitorApprovedAt: audit.monitorApprovedAt,
        revisionCount: audit.revisionCount,
        createdAt: audit.createdAt,
        updatedAt: audit.updatedAt,
        report: {
          id: audit.report.id,
          description: audit.report.description,
          locationDetail: audit.report.locationDetail,
          status: audit.report.status,
          upvoteCount: audit.report.upvoteCount,
          rejectionReason: audit.report.rejectionReason,
          createdAt: audit.report.createdAt,
          updatedAt: audit.report.updatedAt,
          media: audit.report.media.map((media) => ({
            id: media.id,
            originalName: media.originalName,
            mimeType: media.mimeType,
            sizeBytes: media.sizeBytes,
            sortOrder: media.sortOrder,
            url: `/api/auditor/tasks/${audit.id}/media/${media.id}`,
          })),
        },
        institution: audit.institution,
        leadAuditor: {
          userId: audit.leadAuditorId,
          fullName: audit.leadAuditor.user.fullName,
        },
        monitorAuditor: audit.monitorAuditor
          ? {
              userId: audit.monitorAuditorId,
              fullName: audit.monitorAuditor.user.fullName,
            }
          : null,
        template: {
          id: audit.templateVersion.id,
          versionNumber: audit.templateVersion.versionNumber,
          notes: audit.templateVersion.notes,
          items: audit.templateVersion.weights.map((weight) => ({
            indicatorId: weight.indicatorId,
            zoneName: weight.zoneName,
            zoneDescription: weight.zoneDescription,
            zoneSortOrder: weight.zoneSortOrder,
            indicatorName: weight.indicatorName,
            indicatorDescription: weight.indicatorDescription,
            indicatorSortOrder: weight.indicatorSortOrder,
            isCritical: weight.indicatorCritical,
            stage: weight.stage,
            weight: Number(weight.weight),
          })),
        },
        stages: requiredStages.map((stage) => {
          const result = stageByNumber.get(stage);
          return {
            stage,
            completed: Boolean(result?.completedAt),
            completedAt: result?.completedAt ?? null,
          };
        }),
        entries: audit.checklistEntries.map((entry) => ({
          indicatorId: entry.indicatorId,
          stage: entry.stage,
          valueNumeric:
            entry.valueNumeric === null ? null : Number(entry.valueNumeric),
          finding: entry.finding,
          updatedAt: entry.updatedAt,
        })),
        monitorNotes: audit.monitorNotes.map((note) => ({
          id: note.id,
          note: note.note,
          createdAt: note.createdAt,
          author: note.author,
        })),
        revisionReasons: audit.report.statusHistory
          .filter(
            (item) =>
              item.reason !== null && item.reason.trim() !== '',
          )
          .map((item) => ({
            id: item.id,
            reason: item.reason ?? '',
            createdAt: item.createdAt,
          })),
        scorePreview,
        scoreSnapshot:
          audit.scoreSnapshot && snapshotSummary
            ? {
                id: audit.scoreSnapshot.id,
                totalScore: Number(audit.scoreSnapshot.totalScore),
                computedScore: snapshotSummary.computedScore,
                capped: snapshotSummary.capped,
                criticalIndicators: snapshotSummary.criticalCauses,
                capReason: snapshotSummary.capReason,
                publishedAt: audit.scoreSnapshot.publishedAt,
                items: audit.scoreSnapshot.items.map((item) => ({
                  indicatorId: item.indicatorId,
                  zoneName: item.zoneName,
                  indicatorName: item.indicatorName,
                  score: Number(item.score),
                  weight: Number(item.weight),
                  finding: item.finding,
                })),
              }
            : null,
        exportUrls:
          audit.report.status === 'published' && audit.scoreSnapshot
            ? {
                pdf: `/api/audits/${audit.id}/export?format=pdf`,
                csv: `/api/audits/${audit.id}/export?format=csv`,
              }
            : null,
      },
    };
  }

  async getTaskMedia(taskId: string, mediaId: string, userId: string) {
    const audit = await this.prisma.audit.findUnique({
      where: { id: taskId },
      select: {
        leadAuditorId: true,
        monitorAuditorId: true,
        report: {
          select: {
            status: true,
            media: {
              where: { id: mediaId },
              select: {
                storageKey: true,
                originalName: true,
                mimeType: true,
              },
            },
          },
        },
      },
    });
    if (!audit) {
      throw new NotFoundException({
        code: 'AUDIT_NOT_FOUND',
        message: 'Tugas audit tidak ditemukan.',
      });
    }
    if (
      audit.leadAuditorId !== userId &&
      audit.monitorAuditorId !== userId
    ) {
      throw new ForbiddenException({
        code: 'AUDIT_ACCESS_DENIED',
        message: 'Anda tidak ditugaskan pada audit ini.',
      });
    }
    if (audit.report.status === 'archived') {
      throw new ForbiddenException({
        code: 'REPORT_ARCHIVED',
        message:
          'Laporan sudah diarsipkan. Akses ke laporan, bukti, dan audit dicabut.',
      });
    }
    const media = audit.report.media[0];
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
    };
  }

  async reviewTask(
    taskId: string,
    userId: string,
    input: ReviewTaskInput,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const audit = await tx.audit.findUnique({
        where: { id: taskId },
        select: {
          id: true,
          leadAuditorId: true,
          monitorAuditorId: true,
          report: { select: { id: true, status: true } },
        },
      });
      if (!audit) {
        throw new NotFoundException({
          code: 'AUDIT_NOT_FOUND',
          message: 'Tugas audit tidak ditemukan.',
        });
      }
      this.assertLeadForAction(audit, userId, audit.report.status);
      const reportId = audit.report.id;
      const now = new Date();

      if (input.action === 'start') {
        if (audit.report.status !== 'assigned') {
          throw this.reviewNotAvailable();
        }
        const changed = await tx.report.updateMany({
          where: { id: reportId, status: 'assigned' },
          data: { status: 'in_review' },
        });
        if (changed.count !== 1) {
          throw this.reportStatusChanged();
        }
        await tx.audit.update({
          where: { id: taskId },
          data: { startedAt: now },
        });
        await tx.reportStatusHistory.create({
          data: {
            reportId,
            fromStatus: 'assigned',
            toStatus: 'in_review',
            changedBy: userId,
            reason: null,
          },
        });
        await tx.auditLog.create({
          data: {
            actorId: userId,
            action: 'audit.review_started',
            entityType: 'audit',
            entityId: taskId,
            metadata: { reportId },
          },
        });
        return { status: 'in_review' };
      }

      if (audit.report.status !== 'in_review') {
        throw this.reviewNotAvailable();
      }

      if (input.action === 'accept') {
        const changed = await tx.report.updateMany({
          where: { id: reportId, status: 'in_review' },
          data: { status: 'in_audit' },
        });
        if (changed.count !== 1) {
          throw this.reportStatusChanged();
        }
        await tx.reportStatusHistory.create({
          data: {
            reportId,
            fromStatus: 'in_review',
            toStatus: 'in_audit',
            changedBy: userId,
            reason: null,
          },
        });
        await tx.auditLog.create({
          data: {
            actorId: userId,
            action: 'audit.review_accepted',
            entityType: 'audit',
            entityId: taskId,
            metadata: { reportId },
          },
        });
        return { status: 'in_audit' };
      }

      const reason = input.reason?.trim();
      if (!reason) {
        throw new BadRequestException({
          code: 'VALIDATION_ERROR',
          message: 'Alasan penolakan laporan wajib diisi.',
          fieldErrors: { reason: ['Alasan penolakan wajib diisi.'] },
        });
      }
      const changed = await tx.report.updateMany({
        where: { id: reportId, status: 'in_review' },
        data: { status: 'rejected', rejectionReason: reason },
      });
      if (changed.count !== 1) {
        throw this.reportStatusChanged();
      }
      await tx.reportStatusHistory.create({
        data: {
          reportId,
          fromStatus: 'in_review',
          toStatus: 'rejected',
          changedBy: userId,
          reason,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: userId,
          action: 'report.rejected',
          entityType: 'report',
          entityId: reportId,
          metadata: { auditId: taskId, reason },
        },
      });
      return { status: 'rejected' };
    });
  }

  async saveStage(
    taskId: string,
    stage: number,
    userId: string,
    input: StagePayloadInput,
  ) {
    if (!Number.isInteger(stage) || stage < 1 || stage > 4) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Tahap audit tidak valid.',
        fieldErrors: { stage: ['Tahap audit harus di antara 1 dan 4.'] },
      });
    }

    return this.prisma.$transaction(async (tx) => {
      const audit = await tx.audit.findUnique({
        where: { id: taskId },
        select: {
          id: true,
          reportId: true,
          institutionId: true,
          leadAuditorId: true,
          monitorAuditorId: true,
          monitorRequired: true,
          templateVersionId: true,
          report: { select: { id: true, status: true } },
          templateVersion: {
            select: {
              weights: {
                select: { indicatorId: true, stage: true },
              },
            },
          },
        },
      });
      if (!audit) {
        throw new NotFoundException({
          code: 'AUDIT_NOT_FOUND',
          message: 'Tugas audit tidak ditemukan.',
        });
      }
      this.assertLeadForAction(audit, userId, audit.report.status);
      if (
        audit.report.status !== 'in_audit' &&
        audit.report.status !== 'revision_required'
      ) {
        throw new ConflictException({
          code: 'STAGE_NOT_EDITABLE',
          message:
            'Tahap audit hanya dapat diisi saat status in_audit atau revision_required.',
        });
      }

      const expectedIds = new Set(
        audit.templateVersion.weights
          .filter((weight) => weight.stage === stage)
          .map((weight) => weight.indicatorId),
      );
      const requiredStages = configuredStages(audit.templateVersion.weights);
      const seen = new Set<string>();
      for (const entry of input.entries) {
        if (seen.has(entry.indicatorId)) {
          throw new BadRequestException({
            code: 'DUPLICATE_CHECKLIST_ENTRY',
            message: 'Indikator yang sama muncul lebih dari sekali.',
            fieldErrors: {
              entries: ['Setiap indikator hanya boleh diisi satu kali.'],
            },
          });
        }
        seen.add(entry.indicatorId);
        if (!expectedIds.has(entry.indicatorId)) {
          throw new BadRequestException({
            code: 'UNKNOWN_STAGE_INDICATOR',
            message: 'Indikator tidak termasuk dalam tahap audit ini.',
            fieldErrors: {
              entries: [
                'Daftar pengisian memuat indikator yang bukan milik tahap ini.',
              ],
            },
          });
        }
      }
      for (const indicatorId of expectedIds) {
        if (!seen.has(indicatorId)) {
          throw new BadRequestException({
            code: 'MISSING_STAGE_ENTRY',
            message:
              'Semua indikator pada tahap ini wajib memiliki nilai.',
            fieldErrors: {
              entries: ['Semua indikator pada tahap ini wajib diisi.'],
            },
          });
        }
      }

      const now = new Date();
      for (const entry of input.entries) {
        const finding = entry.finding?.trim() ? entry.finding.trim() : null;
        await tx.auditChecklistEntry.upsert({
          where: {
            auditId_indicatorId: {
              auditId: taskId,
              indicatorId: entry.indicatorId,
            },
          },
          create: {
            auditId: taskId,
            indicatorId: entry.indicatorId,
            stage,
            valueNumeric: entry.valueNumeric,
            finding,
            updatedBy: userId,
          },
          update: {
            stage,
            valueNumeric: entry.valueNumeric,
            finding,
            updatedBy: userId,
          },
        });
      }

      await tx.auditStageResult.upsert({
        where: { auditId_stage: { auditId: taskId, stage } },
        create: {
          auditId: taskId,
          stage,
          completedAt: now,
          completedBy: userId,
        },
        update: {
          completedAt: now,
          completedBy: userId,
        },
      });

      await tx.report.update({
        where: { id: audit.reportId },
        data: { updatedAt: now },
      });

      await tx.auditLog.create({
        data: {
          actorId: userId,
          action: 'audit.stage_saved',
          entityType: 'audit',
          entityId: taskId,
          metadata: { stage, entryCount: expectedIds.size },
        },
      });

      let reportStatus: string = audit.report.status;

      if (audit.report.status === 'in_audit') {
        const completed = await tx.auditStageResult.findMany({
          where: { auditId: taskId, completedAt: { not: null } },
          select: { stage: true },
        });
        const completedStages = completed.map((item) => item.stage);
        if (
          audit.monitorRequired &&
          allStagesComplete(requiredStages, completedStages)
        ) {
          const changed = await tx.report.updateMany({
            where: { id: audit.reportId, status: 'in_audit' },
            data: { status: 'pending_monitor' },
          });
          if (changed.count !== 1) {
            throw this.reportStatusChanged();
          }
          await tx.audit.update({
            where: { id: taskId },
            data: { completedAt: now },
          });
          await tx.reportStatusHistory.create({
            data: {
              reportId: audit.reportId,
              fromStatus: 'in_audit',
              toStatus: 'pending_monitor',
              changedBy: userId,
              reason: null,
            },
          });
          await tx.auditLog.create({
            data: {
              actorId: userId,
              action: 'audit.submitted_to_monitor',
              entityType: 'audit',
              entityId: taskId,
              metadata: { reportId: audit.reportId },
            },
          });
          reportStatus = 'pending_monitor';
        }
      }

      return {
        stage: {
          stage,
          completed: true,
          completedAt: now,
          entriesCount: expectedIds.size,
          reportStatus,
          snapshot: null,
        },
      };
    });
  }

  async publishTask(taskId: string, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const audit = await tx.audit.findUnique({
        where: { id: taskId },
        select: {
          id: true,
          reportId: true,
          institutionId: true,
          templateVersionId: true,
          leadAuditorId: true,
          monitorAuditorId: true,
          monitorRequired: true,
          report: { select: { id: true, status: true } },
          templateVersion: {
            select: { weights: { select: { stage: true } } },
          },
          stageResults: {
            where: { completedAt: { not: null } },
            select: { stage: true },
          },
        },
      });
      if (!audit) {
        throw new NotFoundException({
          code: 'AUDIT_NOT_FOUND',
          message: 'Tugas audit tidak ditemukan.',
        });
      }
      this.assertLeadForAction(audit, userId, audit.report.status);
      if (audit.monitorRequired) {
        throw new ConflictException({
          code: 'MONITOR_APPROVAL_REQUIRED',
          message:
            'Audit dengan monitor hanya dapat diterbitkan setelah monitor menyetujui hasilnya.',
        });
      }
      if (audit.report.status !== 'in_audit') {
        throw new ConflictException({
          code: 'TASK_NOT_PUBLISHABLE',
          message:
            'Hasil audit hanya dapat diterbitkan saat status Audit berjalan.',
        });
      }
      const requiredStages = configuredStages(audit.templateVersion.weights);
      if (
        !allStagesComplete(
          requiredStages,
          audit.stageResults.map((result) => result.stage),
        )
      ) {
        throw new BadRequestException({
          code: 'AUDIT_INCOMPLETE',
          message: 'Selesaikan semua tahap audit sebelum menerbitkan skor.',
          fieldErrors: {
            form: ['Semua tahap audit harus selesai sebelum diterbitkan.'],
          },
        });
      }

      const snapshot = await this.publishScoreInTx(
        tx,
        audit,
        audit.reportId,
        userId,
        'in_audit',
      );
      const now = new Date();
      await tx.audit.update({
        where: { id: taskId },
        data: { completedAt: now },
      });
      await tx.auditLog.create({
        data: {
          actorId: userId,
          action: 'audit.published_by_lead',
          entityType: 'audit',
          entityId: taskId,
          metadata: { reportId: audit.reportId, snapshotId: snapshot.id },
        },
      });
      return { status: 'published', scoreSnapshot: snapshot };
    });
  }

  async resubmitTask(taskId: string, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const audit = await tx.audit.findUnique({
        where: { id: taskId },
        select: {
          id: true,
          reportId: true,
          leadAuditorId: true,
          monitorAuditorId: true,
          revisionCount: true,
          report: { select: { id: true, status: true } },
          templateVersion: {
            select: { weights: { select: { stage: true } } },
          },
          stageResults: {
            where: { completedAt: { not: null } },
            select: { stage: true },
          },
        },
      });
      if (!audit) {
        throw new NotFoundException({
          code: 'AUDIT_NOT_FOUND',
          message: 'Tugas audit tidak ditemukan.',
        });
      }
      this.assertLeadForAction(audit, userId, audit.report.status);
      if (audit.report.status !== 'revision_required') {
        throw new ConflictException({
          code: 'TASK_NOT_REVISABLE',
          message:
            'Hasil audit hanya dapat dikirim ulang saat status revision_required.',
        });
      }
      const requiredStages = configuredStages(audit.templateVersion.weights);
      if (
        !allStagesComplete(
          requiredStages,
          audit.stageResults.map((item) => item.stage),
        )
      ) {
        throw new BadRequestException({
          code: 'AUDIT_INCOMPLETE',
          message:
            'Selesaikan semua tahap audit yang memiliki indikator sebelum mengirim ulang.',
          fieldErrors: {
            form: ['Semua tahap audit harus selesai sebelum dikirim ulang.'],
          },
        });
      }

      const changed = await tx.report.updateMany({
        where: { id: audit.reportId, status: 'revision_required' },
        data: { status: 'pending_monitor' },
      });
      if (changed.count !== 1) {
        throw this.reportStatusChanged();
      }
      const now = new Date();
      await tx.audit.update({
        where: { id: taskId },
        data: { completedAt: now, monitorApprovedAt: null },
      });
      await tx.reportStatusHistory.create({
        data: {
          reportId: audit.reportId,
          fromStatus: 'revision_required',
          toStatus: 'pending_monitor',
          changedBy: userId,
          reason: 'Hasil revisi dikirim ulang oleh lead.',
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: userId,
          action: 'audit.resubmitted_to_monitor',
          entityType: 'audit',
          entityId: taskId,
          metadata: {
            reportId: audit.reportId,
            revisionCount: audit.revisionCount,
          },
        },
      });
      return { status: 'pending_monitor' };
    });
  }

  async addMonitorNote(
    taskId: string,
    userId: string,
    input: MonitorNoteInput,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const audit = await tx.audit.findUnique({
        where: { id: taskId },
        select: {
          id: true,
          reportId: true,
          leadAuditorId: true,
          monitorAuditorId: true,
          report: { select: { status: true } },
        },
      });
      if (!audit) {
        throw new NotFoundException({
          code: 'AUDIT_NOT_FOUND',
          message: 'Tugas audit tidak ditemukan.',
        });
      }
      if (
        audit.leadAuditorId !== userId &&
        audit.monitorAuditorId !== userId
      ) {
        throw new ForbiddenException({
          code: 'AUDIT_ACCESS_DENIED',
          message: 'Anda tidak ditugaskan pada audit ini.',
        });
      }
      if (audit.monitorAuditorId !== userId) {
        throw new ForbiddenException({
          code: 'MONITOR_ONLY',
          message: 'Catatan monitoring hanya dapat ditambahkan oleh monitor.',
        });
      }
      if (audit.report.status === 'archived') {
        throw new ForbiddenException({
          code: 'REPORT_ARCHIVED',
          message:
            'Laporan sudah diarsipkan. Akses ke laporan, bukti, dan audit dicabut.',
        });
      }
      if (
        audit.report.status === 'published' ||
        audit.report.status === 'rejected'
      ) {
        throw new ConflictException({
          code: 'NOTES_CLOSED',
          message:
            'Catatan monitoring ditutup setelah laporan dipublikasikan atau ditolak.',
        });
      }

      const note = await tx.monitorNote.create({
        data: {
          auditId: taskId,
          authorId: userId,
          note: input.note,
        },
        select: {
          id: true,
          note: true,
          createdAt: true,
          author: { select: { id: true, fullName: true } },
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: userId,
          action: 'monitor.note_added',
          entityType: 'audit',
          entityId: taskId,
          metadata: { reportId: audit.reportId },
        },
      });
      return { note };
    });
  }

  async monitorDecision(
    taskId: string,
    userId: string,
    input: MonitorDecisionInput,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const audit = await tx.audit.findUnique({
        where: { id: taskId },
        select: {
          id: true,
          reportId: true,
          institutionId: true,
          templateVersionId: true,
          leadAuditorId: true,
          monitorAuditorId: true,
          monitorRequired: true,
          completedAt: true,
          revisionCount: true,
          report: { select: { id: true, status: true } },
        },
      });
      if (!audit) {
        throw new NotFoundException({
          code: 'AUDIT_NOT_FOUND',
          message: 'Tugas audit tidak ditemukan.',
        });
      }
      if (
        audit.leadAuditorId !== userId &&
        audit.monitorAuditorId !== userId
      ) {
        throw new ForbiddenException({
          code: 'AUDIT_ACCESS_DENIED',
          message: 'Anda tidak ditugaskan pada audit ini.',
        });
      }
      if (audit.monitorAuditorId !== userId) {
        throw new ForbiddenException({
          code: 'MONITOR_ONLY',
          message: 'Keputusan monitoring hanya dapat diambil oleh monitor.',
        });
      }
      if (audit.report.status === 'archived') {
        throw new ForbiddenException({
          code: 'REPORT_ARCHIVED',
          message:
            'Laporan sudah diarsipkan. Akses ke laporan, bukti, dan audit dicabut.',
        });
      }
      if (audit.report.status !== 'pending_monitor') {
        throw new ConflictException({
          code: 'REPORT_NOT_PENDING_MONITOR',
          message:
            'Keputusan monitor hanya tersedia saat laporan menunggu monitor.',
        });
      }

      if (input.decision === 'approve') {
        const snapshot = await this.publishScoreInTx(
          tx,
          audit,
          audit.reportId,
          userId,
          'pending_monitor',
        );
        const now = new Date();
        await tx.audit.update({
          where: { id: taskId },
          data: { monitorApprovedAt: now, completedAt: audit.completedAt ?? now },
        });
        await tx.auditLog.create({
          data: {
            actorId: userId,
            action: 'monitor.approved',
            entityType: 'audit',
            entityId: taskId,
            metadata: { reportId: audit.reportId, snapshotId: snapshot.id },
          },
        });
        return { status: 'published', scoreSnapshot: snapshot };
      }

      const reason = input.reason?.trim();
      if (!reason) {
        throw new BadRequestException({
          code: 'VALIDATION_ERROR',
          message: 'Alasan penolakan monitor wajib diisi.',
          fieldErrors: { reason: ['Alasan penolakan monitor wajib diisi.'] },
        });
      }
      const changed = await tx.report.updateMany({
        where: { id: audit.reportId, status: 'pending_monitor' },
        data: { status: 'revision_required' },
      });
      if (changed.count !== 1) {
        throw this.reportStatusChanged();
      }
      const updatedAudit = await tx.audit.update({
        where: { id: taskId },
        data: {
          revisionCount: { increment: 1 },
          monitorApprovedAt: null,
          completedAt: null,
        },
        select: { revisionCount: true },
      });
      await tx.reportStatusHistory.create({
        data: {
          reportId: audit.reportId,
          fromStatus: 'pending_monitor',
          toStatus: 'revision_required',
          changedBy: userId,
          reason,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: userId,
          action: 'monitor.rejected',
          entityType: 'audit',
          entityId: taskId,
          metadata: {
            reportId: audit.reportId,
            reason,
            revisionCount: updatedAudit.revisionCount,
          },
        },
      });
      return {
        status: 'revision_required',
        revisionCount: updatedAudit.revisionCount,
      };
    });
  }

  private async publishScoreInTx(
    tx: Prisma.TransactionClient,
    audit: PublishableAudit,
    reportId: string,
    actorId: string,
    previousStatus: string,
  ) {
    const weights = await tx.weight.findMany({
      where: { templateVersionId: audit.templateVersionId },
      select: {
        indicatorId: true,
        zoneName: true,
        zoneSortOrder: true,
        indicatorName: true,
        indicatorSortOrder: true,
        weight: true,
        indicatorCritical: true,
        indicator: { select: { zoneId: true } },
      },
      orderBy: [
        { stage: 'asc' },
        { zoneSortOrder: 'asc' },
        { indicatorSortOrder: 'asc' },
      ],
    });
    if (weights.length === 0) {
      throw new BadRequestException({
        code: 'INVALID_TEMPLATE',
        message: 'Versi template audit tidak memiliki indikator.',
      });
    }

    const entries = await tx.auditChecklistEntry.findMany({
      where: { auditId: audit.id },
      select: { indicatorId: true, valueNumeric: true, finding: true },
    });
    const entryByIndicator = new Map(
      entries.map((entry) => [entry.indicatorId, entry]),
    );

    const scoredItems = weights.map((weight) => {
      const entry = entryByIndicator.get(weight.indicatorId);
      if (!entry || entry.valueNumeric === null) {
        throw new BadRequestException({
          code: 'AUDIT_INCOMPLETE',
          message:
            'Semua indikator template wajib memiliki nilai sebelum publikasi.',
          fieldErrors: {
            form: ['Hasil audit belum lengkap untuk dipublikasikan.'],
          },
        });
      }
      return {
        zoneId: weight.indicator.zoneId,
        indicatorId: weight.indicatorId,
        zoneName: weight.zoneName,
        indicatorName: weight.indicatorName,
        zoneSortOrder: weight.zoneSortOrder,
        indicatorSortOrder: weight.indicatorSortOrder,
        weight: Number(weight.weight),
        score: Number(entry.valueNumeric),
        finding: entry.finding,
        isCritical: weight.indicatorCritical,
      };
    });
    const snapshotItems = scoredItems.map((item) => ({
      zoneId: item.zoneId,
      indicatorId: item.indicatorId,
      zoneName: item.zoneName,
      indicatorName: item.indicatorName,
      zoneSortOrder: item.zoneSortOrder,
      indicatorSortOrder: item.indicatorSortOrder,
      weight: item.weight,
      score: item.score,
      finding: item.finding,
    }));
    const totalWeight = roundScore(
      snapshotItems.reduce((total, item) => total + item.weight, 0),
    );
    if (!(totalWeight > 0)) {
      throw new BadRequestException({
        code: 'INVALID_TEMPLATE',
        message: 'Total bobot template harus lebih dari 0.',
      });
    }
    const calculation = calculateFinalScore(scoredItems);
    const totalScore = calculation.finalScore;
    const computedScore = calculation.computedScore;
    const criticalIndicatorIds = calculation.criticalCauses.map(
      (cause) => cause.indicatorId,
    );
    const capReason = buildScoreCapReason(
      computedScore,
      totalScore,
      calculation.criticalCauses,
    );

    const existingSnapshot = await tx.scoreSnapshot.findUnique({
      where: { auditId: audit.id },
      select: { id: true },
    });
    if (existingSnapshot) {
      throw new ConflictException({
        code: 'PUBLICATION_CONFLICT',
        message: 'Skor audit ini sudah pernah dipublikasikan.',
      });
    }

    const changed = await tx.report.updateMany({
      where: { id: reportId, status: previousStatus as never },
      data: { status: 'published' },
    });
    if (changed.count !== 1) {
      throw this.reportStatusChanged();
    }

    const now = new Date();
    const snapshot = await tx.scoreSnapshot.create({
      data: {
        institutionId: audit.institutionId,
        auditId: audit.id,
        templateVersionId: audit.templateVersionId,
        totalScore,
        computedScore,
        criticalIndicatorIds,
        publishedAt: now,
        items: { create: snapshotItems },
      },
      select: {
        id: true,
        totalScore: true,
        computedScore: true,
        publishedAt: true,
      },
    });

    await tx.reportStatusHistory.create({
      data: {
        reportId,
        fromStatus: previousStatus as never,
        toStatus: 'published',
        changedBy: actorId,
        reason: null,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: 'report.published',
        entityType: 'report',
        entityId: reportId,
        metadata: {
          auditId: audit.id,
          snapshotId: snapshot.id,
          totalScore: Number(snapshot.totalScore),
          computedScore: Number(snapshot.computedScore),
          criticalIndicatorIds,
          templateVersionId: audit.templateVersionId,
        },
      },
    });

    return {
      id: snapshot.id,
      totalScore: Number(snapshot.totalScore),
      computedScore: Number(snapshot.computedScore),
      capped: calculation.capped,
      criticalIndicators: calculation.criticalCauses,
      capReason,
      publishedAt: snapshot.publishedAt,
    };
  }

  private assertLeadForAction(
    audit: {
      leadAuditorId: string;
      monitorAuditorId: string | null;
    },
    userId: string,
    reportStatus: string,
  ): void {
    if (reportStatus === 'archived') {
      throw new ForbiddenException({
        code: 'REPORT_ARCHIVED',
        message:
          'Laporan sudah diarsipkan. Akses ke laporan, bukti, dan audit dicabut.',
      });
    }
    if (audit.monitorAuditorId === userId) {
      throw new ForbiddenException({
        code: 'LEAD_ONLY',
        message: 'Tindakan ini hanya dapat dilakukan oleh lead auditor.',
      });
    }
    if (audit.leadAuditorId !== userId) {
      throw new ForbiddenException({
        code: 'AUDIT_ACCESS_DENIED',
        message: 'Anda tidak ditugaskan sebagai lead pada audit ini.',
      });
    }
  }

  private reportNotAssignable(): ConflictException {
    return new ConflictException({
      code: 'REPORT_NOT_ASSIGNABLE',
      message:
        'Laporan sudah tidak berstatus submitted. Muat ulang antrean lalu coba lagi.',
      fieldErrors: {
        reportId: ['Laporan sudah tidak berada di antrean submitted.'],
      },
    });
  }

  private reportStatusChanged(): ConflictException {
    return new ConflictException({
      code: 'REPORT_STATUS_CHANGED',
      message:
        'Status laporan berubah saat proses berjalan. Muat ulang lalu coba lagi.',
    });
  }

  private reviewNotAvailable(): ConflictException {
    return new ConflictException({
      code: 'REPORT_NOT_REVIEWABLE',
      message:
        'Tindakan tinjau bukti tidak tersedia untuk status laporan saat ini.',
    });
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
