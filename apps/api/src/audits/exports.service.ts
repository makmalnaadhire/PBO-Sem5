import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { latestStageCompletion } from './audit-date.util.js';
import { buildCsv, buildPdf } from './export.util.js';
import { summarizeScoreSnapshot } from './scoring.util.js';

function formatWita(value: Date): string {
  return `${new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'Asia/Makassar',
  }).format(value)} WITA`;
}

@Injectable()
export class ExportsService {
  constructor(private readonly prisma: PrismaService) {}

  async exportAudit(auditId: string, format: 'pdf' | 'csv', user: AuthUser) {
    const audit = await this.prisma.audit.findUnique({
      where: { id: auditId },
      select: {
        id: true,
        reportId: true,
        leadAuditorId: true,
        monitorAuditorId: true,
        institution: {
          select: { name: true, slug: true, address: true, city: true },
        },
        report: { select: { id: true, status: true } },
        leadAuditor: {
          include: { user: { select: { fullName: true } } },
        },
        monitorAuditor: {
          include: { user: { select: { fullName: true } } },
        },
        templateVersion: {
          select: {
            versionNumber: true,
            weights: { select: { stage: true } },
          },
        },
        stageResults: { select: { stage: true, completedAt: true } },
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
                zoneSortOrder: true,
                indicatorSortOrder: true,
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
        message: 'Audit tidak ditemukan.',
      });
    }

    const isAdmin = user.role === 'admin';
    const isAssignedAuditor =
      user.role === 'auditor' &&
      (user.id === audit.leadAuditorId || user.id === audit.monitorAuditorId);
    if (!isAdmin && !isAssignedAuditor) {
      throw new ForbiddenException({
        code: 'EXPORT_FORBIDDEN',
        message:
          'Hanya lead atau monitor yang ditugaskan dan admin yang dapat mengekspor laporan resmi.',
      });
    }
    if (audit.report.status !== 'published' || !audit.scoreSnapshot) {
      throw new ConflictException({
        code: 'EXPORT_NOT_AVAILABLE',
        message:
          'Laporan resmi hanya dapat diekspor setelah audit dipublikasikan.',
      });
    }

    const snapshot = audit.scoreSnapshot;
    const leadName = audit.leadAuditor.user.fullName;
    const monitorName = audit.monitorAuditor?.user.fullName ?? 'Tidak ada';
    const publishedLabel = formatWita(snapshot.publishedAt);
    const auditDate = latestStageCompletion(
      audit.stageResults,
      audit.templateVersion.weights.map((weight) => weight.stage),
    );
    const auditDateLabel = auditDate
      ? formatWita(auditDate)
      : 'Tidak tercatat';
    const totalScore = Number(snapshot.totalScore).toFixed(2);
    const totalScorePdf = totalScore.replace('.', ',');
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
    const computedScoreLabel = scoreSummary.computedScore.toFixed(2);
    const capReason = scoreSummary.capReason ?? '';

    let buffer: Buffer;
    let contentType: string;
    if (format === 'csv') {
      const rows: Array<Array<string | number | null>> = [
        [
          'institusi',
          'alamat',
          'kota',
          'tanggal_publikasi',
          'tanggal_audit',
          'versi_template',
          'lead_auditor',
          'monitor',
          'skor_total',
          'skor_hitungan',
          'alasan_pembatasan',
          'zona',
          'indikator',
          'bobot',
          'skor',
          'temuan',
        ],
      ];
      for (const item of snapshot.items) {
        rows.push([
          audit.institution.name,
          audit.institution.address,
          audit.institution.city,
          publishedLabel,
          auditDateLabel,
          audit.templateVersion.versionNumber,
          leadName,
          monitorName,
          totalScore,
          computedScoreLabel,
          capReason,
          item.zoneName,
          item.indicatorName,
          Number(item.weight),
          Number(item.score),
          item.finding ?? '',
        ]);
      }
      buffer = buildCsv(rows);
      contentType = 'text/csv; charset=utf-8';
    } else {
      const lines = [
        'Laporan Resmi EduTrax',
        `Institusi: ${audit.institution.name}`,
        `Alamat: ${audit.institution.address}, ${audit.institution.city}`,
        `Tanggal publikasi: ${publishedLabel}`,
        `Tanggal audit: ${auditDateLabel}`,
        `Versi template: v${audit.templateVersion.versionNumber}`,
        `Lead auditor: ${leadName}`,
        `Monitor: ${monitorName}`,
        `Skor total: ${totalScorePdf} / 100`,
        ...(scoreSummary.capReason
          ? [`Alasan pembatasan skor: ${scoreSummary.capReason}`]
          : []),
        '',
        'Rincian zona, indikator, dan temuan:',
      ];
      for (const item of snapshot.items) {
        const itemScorePdf = Number(item.score).toFixed(2).replace('.', ',');
        const itemWeightPdf = String(Number(item.weight)).replace('.', ',');
        lines.push(
          `- ${item.zoneName} / ${item.indicatorName}: skor ${itemScorePdf}, bobot ${itemWeightPdf}${item.finding ? `, temuan: ${item.finding}` : ''}`,
        );
      }
      lines.push(
        '',
        'Dokumen ini tidak memuat identitas pelapor maupun foto bukti mentah.',
      );
      buffer = buildPdf(lines);
      contentType = 'application/pdf';
    }

    const filename = `laporan-resmi-${audit.institution.slug}-${audit.id.slice(0, 8)}.${format}`;
    await this.prisma.$transaction([
      this.prisma.exportLog.create({
        data: {
          auditId: audit.id,
          snapshotId: snapshot.id,
          actorId: user.id,
          format,
        },
      }),
      this.prisma.auditLog.create({
        data: {
          actorId: user.id,
          action: 'report.exported',
          entityType: 'audit',
          entityId: audit.id,
          metadata: {
            format,
            snapshotId: snapshot.id,
            reportId: audit.reportId,
          },
        },
      }),
    ]);

    return { buffer, filename, contentType };
  }
}
