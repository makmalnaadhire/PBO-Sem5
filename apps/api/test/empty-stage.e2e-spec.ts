import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  SESSION_COOKIE,
  SESSION_TTL_MS,
} from '../src/auth/session.constants.js';

describe('Audit dengan tahap kosong (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let auditorToken = '';
  let auditId = '';
  let reportId = '';
  let templateVersionId = '';
  let previousActiveVersionId: string | null = null;
  const createdUserIds: string[] = [];
  const createdZoneIds: string[] = [];
  const createdIndicatorIds: string[] = [];
  const createdInstitutionIds: string[] = [];
  let previousStatus: 'archived' | 'active' | null = null;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);

    const existingActive = await prisma.checklistTemplateVersion.findFirst({
      where: { status: 'active' },
      select: { id: true },
    });
    previousActiveVersionId = existingActive?.id ?? null;
    if (previousActiveVersionId) {
      await prisma.checklistTemplateVersion.update({
        where: { id: previousActiveVersionId },
        data: { status: 'archived' },
      });
      previousStatus = 'active';
    }

    const runId = randomUUID();
    const admin = await prisma.user.create({
      data: {
        email: `e2e-empty-admin-${runId}@edutrax.test`,
        passwordHash: 'unused',
        fullName: 'Admin Empty Stage',
        role: 'admin',
        status: 'active',
      },
    });
    createdUserIds.push(admin.id);

    const reporter = await prisma.user.create({
      data: {
        email: `e2e-empty-reporter-${runId}@edutrax.test`,
        passwordHash: 'unused',
        fullName: 'Pelapor Empty Stage',
        role: 'user',
        status: 'active',
      },
    });
    createdUserIds.push(reporter.id);

    const auditor = await prisma.user.create({
      data: {
        email: `e2e-empty-auditor-${runId}@edutrax.test`,
        passwordHash: 'unused',
        fullName: 'Auditor Empty Stage',
        role: 'auditor',
        status: 'active',
        auditorProfile: {
          create: {
            homeInstitutionId: null,
            verifiedAt: new Date(),
            verifiedBy: admin.id,
          },
        },
      },
    });
    createdUserIds.push(auditor.id);

    const rawToken = randomBytes(32).toString('base64url');
    auditorToken = rawToken;
    await prisma.session.create({
      data: {
        userId: auditor.id,
        tokenHash: createHash('sha256').update(rawToken).digest('hex'),
        expiresAt: new Date(Date.now() + SESSION_TTL_MS),
      },
    });

    const institution = await prisma.institution.create({
      data: {
        name: `Institusi Empty Stage ${runId}`,
        slug: `institusi-empty-stage-${runId}`,
        address: 'Jl. Uji Tahap Kosong',
        city: 'Balikpapan',
        description: 'Institusi uji tahap kosong.',
        isActive: true,
      },
    });
    createdInstitutionIds.push(institution.id);

    const zone = await prisma.zone.create({
      data: {
        name: `Zona Empty Stage ${runId}`,
        description: 'Zona uji',
        sortOrder: 1,
        isActive: true,
      },
    });
    createdZoneIds.push(zone.id);

    const indicatorOne = await prisma.indicator.create({
      data: {
        zoneId: zone.id,
        name: `Indikator Satu ${runId}`,
        description: 'Indikator tahap satu',
        sortOrder: 1,
        isActive: true,
      },
    });
    const indicatorTwo = await prisma.indicator.create({
      data: {
        zoneId: zone.id,
        name: `Indikator Dua ${runId}`,
        description: 'Indikator tahap dua',
        sortOrder: 2,
        isActive: true,
      },
    });
    createdIndicatorIds.push(indicatorOne.id, indicatorTwo.id);

    const latestVersion = await prisma.checklistTemplateVersion.aggregate({
      _max: { versionNumber: true },
    });
    const templateVersion = await prisma.checklistTemplateVersion.create({
      data: {
        versionNumber: (latestVersion._max.versionNumber ?? 0) + 1,
        status: 'active',
        createdBy: admin.id,
        notes: 'Template hanya tahap 1 dan 2',
        activatedAt: new Date(),
        weights: {
          create: [
            {
              indicatorId: indicatorOne.id,
              zoneName: zone.name,
              zoneDescription: zone.description,
              zoneSortOrder: zone.sortOrder,
              indicatorName: indicatorOne.name,
              indicatorDescription: indicatorOne.description,
              indicatorSortOrder: indicatorOne.sortOrder,
              stage: 1,
              weight: 2,
            },
            {
              indicatorId: indicatorTwo.id,
              zoneName: zone.name,
              zoneDescription: zone.description,
              zoneSortOrder: zone.sortOrder,
              indicatorName: indicatorTwo.name,
              indicatorDescription: indicatorTwo.description,
              indicatorSortOrder: indicatorTwo.sortOrder,
              stage: 2,
              weight: 1,
            },
          ],
        },
      },
    });
    templateVersionId = templateVersion.id;

    const report = await prisma.report.create({
      data: {
        institutionId: institution.id,
        reporterId: reporter.id,
        description: 'Laporan uji tahap kosong',
        locationDetail: 'Lorong uji tahap kosong',
        status: 'in_audit',
      },
    });
    reportId = report.id;

    const audit = await prisma.audit.create({
      data: {
        reportId: report.id,
        institutionId: institution.id,
        leadAuditorId: auditor.id,
        monitorRequired: false,
        templateVersionId: templateVersion.id,
        startedAt: new Date(),
      },
    });
    auditId = audit.id;
  });

  afterAll(async () => {
    if (!prisma) {
      await app?.close();
      return;
    }

    const entityIds = [auditId, reportId, templateVersionId].filter(Boolean);
    if (createdUserIds.length > 0 || entityIds.length > 0) {
      await prisma.auditLog.deleteMany({
        where: {
          OR: [
            ...(createdUserIds.length > 0
              ? [{ actorId: { in: createdUserIds } }]
              : []),
            ...(entityIds.length > 0
              ? [{ entityId: { in: entityIds } }]
              : []),
          ],
        },
      });
    }
    if (auditId) {
      await prisma.scoreSnapshot.deleteMany({ where: { auditId } });
      await prisma.auditStageResult.deleteMany({ where: { auditId } });
      await prisma.auditChecklistEntry.deleteMany({ where: { auditId } });
      await prisma.audit.deleteMany({ where: { id: auditId } });
    }
    if (reportId) {
      await prisma.reportStatusHistory.deleteMany({ where: { reportId } });
      await prisma.report.deleteMany({ where: { id: reportId } });
    }
    if (templateVersionId) {
      await prisma.checklistTemplateVersion.deleteMany({
        where: { id: templateVersionId },
      });
    }
    if (previousActiveVersionId && previousStatus === 'active') {
      await prisma.checklistTemplateVersion.updateMany({
        where: { id: previousActiveVersionId, status: 'archived' },
        data: { status: 'active' },
      });
    }
    await prisma.indicator.deleteMany({
      where: { id: { in: createdIndicatorIds } },
    });
    await prisma.zone.deleteMany({
      where: { id: { in: createdZoneIds } },
    });
    await prisma.institution.deleteMany({
      where: { id: { in: createdInstitutionIds } },
    });
    await prisma.session.deleteMany({
      where: { userId: { in: createdUserIds } },
    });
    await prisma.auditorProfile.deleteMany({
      where: { userId: { in: createdUserIds } },
    });
    await prisma.user.deleteMany({
      where: { id: { in: createdUserIds } },
    });
    await app.close();
  });

  it('menyembunyikan tahap tanpa indikator dan tidak menerbitkan tanpa aksi Terbitkan', async () => {
    const cookie = `${SESSION_COOKIE}=${auditorToken}`;
    const detail = await request(app.getHttpServer())
      .get(`/auditor/tasks/${auditId}`)
      .set('Cookie', cookie)
      .expect(200);
    expect(
      detail.body.task.stages.map((item: { stage: number }) => item.stage),
    ).toEqual([1, 2]);
    const templateItems = detail.body.task.template.items as Array<{
      indicatorId: string;
      stage: number;
    }>;
    const indicatorOne = templateItems.find((item) => item.stage === 1);
    const indicatorTwo = templateItems.find((item) => item.stage === 2);
    expect(indicatorOne).toBeDefined();
    expect(indicatorTwo).toBeDefined();

    const incompletePublish = await request(app.getHttpServer())
      .post(`/auditor/tasks/${auditId}/publish`)
      .set('Cookie', cookie)
      .expect(400);
    expect(incompletePublish.body.code).toBe('AUDIT_INCOMPLETE');

    const stageOne = await request(app.getHttpServer())
      .put(`/auditor/tasks/${auditId}/stages/1`)
      .set('Cookie', cookie)
      .send({
        entries: [
          { indicatorId: indicatorOne!.indicatorId, valueNumeric: 80 },
        ],
      })
      .expect(200);
    expect(stageOne.body.stage.reportStatus).toBe('in_audit');
    const stageTwo = await request(app.getHttpServer())
      .put(`/auditor/tasks/${auditId}/stages/2`)
      .set('Cookie', cookie)
      .send({
        entries: [
          { indicatorId: indicatorTwo!.indicatorId, valueNumeric: 60 },
        ],
      })
      .expect(200);
    expect(stageTwo.body.stage).toMatchObject({
      reportStatus: 'in_audit',
      snapshot: null,
    });
    expect(
      await prisma.scoreSnapshot.count({ where: { auditId } }),
    ).toBe(0);

    const published = await request(app.getHttpServer())
      .post(`/auditor/tasks/${auditId}/publish`)
      .set('Cookie', cookie)
      .expect(201);
    expect(published.body).toMatchObject({
      status: 'published',
      scoreSnapshot: { totalScore: 73.33 },
    });
    const stored = await prisma.report.findUniqueOrThrow({
      where: { id: reportId },
      include: { audit: true },
    });
    expect(stored.status).toBe('published');
    expect(stored.audit?.completedAt).not.toBeNull();
  });
});
