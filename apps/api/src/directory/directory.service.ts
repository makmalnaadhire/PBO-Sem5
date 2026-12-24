import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import type { AuthUser } from '../auth/auth.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { summarizeScoreSnapshot } from '../audits/scoring.util.js';
import type { CriticalScoreCause } from '../audits/scoring.util.js';
import type { ListDirectoryQuery } from './directory.schemas.js';

function roundScore(value: number): number {
  return Math.round(value * 100) / 100;
}

@Injectable()
export class DirectoryService {
  constructor(private readonly prisma: PrismaService) {}

  async listInstitutions(query: ListDirectoryQuery) {
    const keyword = query.q?.trim();
    const city = query.city?.trim();

    const where: Prisma.InstitutionWhereInput = { isActive: true };
    if (city) {
      where.city = { equals: city, mode: 'insensitive' };
    }
    if (keyword) {
      where.OR = [
        { name: { contains: keyword, mode: 'insensitive' } },
        { address: { contains: keyword, mode: 'insensitive' } },
        { city: { contains: keyword, mode: 'insensitive' } },
        { description: { contains: keyword, mode: 'insensitive' } },
      ];
    }

    const institutions = await this.prisma.institution.findMany({
      where,
      select: {
        id: true,
        name: true,
        slug: true,
        address: true,
        city: true,
        description: true,
        scoreSnapshots: {
          where: {
            audit: { is: { report: { is: { status: 'published' } } } },
          },
          select: { totalScore: true, publishedAt: true },
          orderBy: { publishedAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { name: 'asc' },
    });

    return institutions.map((institution) => {
      const latest = institution.scoreSnapshots[0] ?? null;
      return {
        id: institution.id,
        name: institution.name,
        slug: institution.slug,
        address: institution.address,
        city: institution.city,
        description: institution.description,
        latestScore: latest ? Number(latest.totalScore) : null,
        publishedAt: latest?.publishedAt ?? null,
      };
    });
  }

  async getInstitutionBySlug(slug: string, viewer: AuthUser | null) {
    const institution = await this.prisma.institution.findFirst({
      where: { slug, isActive: true },
      select: {
        id: true,
        name: true,
        slug: true,
        address: true,
        city: true,
        description: true,
        scoreSnapshots: {
          where: {
            audit: { is: { report: { is: { status: 'published' } } } },
          },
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
                zoneSortOrder: true,
                indicatorSortOrder: true,
                score: true,
                weight: true,
              },
              orderBy: [
                { zoneSortOrder: 'asc' },
                { indicatorSortOrder: 'asc' },
              ],
            },
          },
          orderBy: { publishedAt: 'desc' },
          take: 1,
        },
        reports: {
          where: { status: { notIn: ['rejected', 'archived'] } },
          select: {
            id: true,
            description: true,
            locationDetail: true,
            status: true,
            upvoteCount: true,
            reporterId: true,
            createdAt: true,
            updatedAt: true,
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!institution) {
      throw new NotFoundException({
        code: 'INSTITUTION_NOT_FOUND',
        message: 'Institusi tidak ditemukan atau sudah nonaktif.',
      });
    }

    const snapshot = institution.scoreSnapshots[0] ?? null;
    let latestScore: {
      id: string;
      totalScore: number;
      computedScore: number;
      capped: boolean;
      capReason: string | null;
      criticalIndicators: CriticalScoreCause[];
      publishedAt: Date;
      templateVersionNumber: number;
      zones: Array<{
        zoneName: string;
        score: number;
        indicators: Array<{
          indicatorName: string;
          score: number;
          weight: number;
        }>;
      }>;
    } | null = null;

    if (snapshot) {
      const zoneMap = new Map<
        string,
        {
          zoneName: string;
          zoneSortOrder: number;
          weightedTotal: number;
          totalWeight: number;
          indicators: Array<{
            indicatorName: string;
            score: number;
            weight: number;
          }>;
        }
      >();
      for (const item of snapshot.items) {
        const weight = Number(item.weight);
        const score = Number(item.score);
        let zone = zoneMap.get(item.zoneName);
        if (!zone) {
          zone = {
            zoneName: item.zoneName,
            zoneSortOrder: item.zoneSortOrder,
            weightedTotal: 0,
            totalWeight: 0,
            indicators: [],
          };
          zoneMap.set(item.zoneName, zone);
        }
        zone.weightedTotal += score * weight;
        zone.totalWeight += weight;
        zone.indicators.push({
          indicatorName: item.indicatorName,
          score,
          weight,
        });
      }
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
      latestScore = {
        id: snapshot.id,
        totalScore: Number(snapshot.totalScore),
        computedScore: scoreSummary.computedScore,
        capped: scoreSummary.capped,
        capReason: scoreSummary.capReason,
        criticalIndicators: scoreSummary.criticalCauses,
        publishedAt: snapshot.publishedAt,
        templateVersionNumber: snapshot.templateVersion.versionNumber,
        zones: Array.from(zoneMap.values())
          .sort(
            (left, right) =>
              left.zoneSortOrder - right.zoneSortOrder ||
              left.zoneName.localeCompare(right.zoneName),
          )
          .map((zone) => ({
            zoneName: zone.zoneName,
            score:
              zone.totalWeight > 0
                ? roundScore(zone.weightedTotal / zone.totalWeight)
                : 0,
            indicators: zone.indicators,
          })),
      };
    }

    const reportIds = institution.reports.map((report) => report.id);
    let votedIds = new Set<string>();
    let bookmarked = false;

    if (viewer?.role === 'user') {
      const [upvotes, bookmark] = await Promise.all([
        reportIds.length > 0
          ? this.prisma.reportUpvote.findMany({
              where: { userId: viewer.id, reportId: { in: reportIds } },
              select: { reportId: true },
            })
          : Promise.resolve([]),
        this.prisma.bookmark.findUnique({
          where: {
            userId_institutionId: {
              userId: viewer.id,
              institutionId: institution.id,
            },
          },
          select: { userId: true },
        }),
      ]);
      votedIds = new Set(upvotes.map((upvote) => upvote.reportId));
      bookmarked = Boolean(bookmark);
    }

    return {
      institution: {
        id: institution.id,
        name: institution.name,
        slug: institution.slug,
        address: institution.address,
        city: institution.city,
        description: institution.description,
      },
      latestScore,
      reports: institution.reports.map((report) => ({
        id: report.id,
        description: report.description,
        locationDetail: report.locationDetail,
        status: report.status,
        upvoteCount: report.upvoteCount,
        createdAt: report.createdAt,
        updatedAt: report.updatedAt,
        viewerHasUpvoted: votedIds.has(report.id),
        viewerIsReporter:
          viewer?.role === 'user' && report.reporterId === viewer.id,
        officialReportUrl:
          report.status === 'published' ? `/laporan/${report.id}` : null,
      })),
      viewer: {
        authenticated: Boolean(viewer),
        role: viewer?.role ?? null,
        bookmarked,
      },
    };
  }
}
