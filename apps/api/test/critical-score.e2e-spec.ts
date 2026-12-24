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

const SCENARIOS = [
  {
    name: 'Ramp 0, lainnya 100',
    overrides: { ramp: 0 },
    computedScore: 80,
    finalScore: 49,
    capped: true,
    causeNames: ['Ramp atau akses tanpa tangga'],
    reason:
      'Skor hitungan 80, dibatasi menjadi 49 karena Ramp atau akses tanpa tangga bernilai 0.',
  },
  {
    name: 'Ramp 0 dan Pintu masuk utama 0, lainnya 100',
    overrides: { ramp: 0, pintu: 0 },
    computedScore: 65,
    finalScore: 49,
    capped: true,
    causeNames: ['Ramp atau akses tanpa tangga', 'Pintu masuk utama'],
    reason: null,
  },
  {
    name: 'Ramp 29, lainnya 100',
    overrides: { ramp: 29 },
    computedScore: 85.8,
    finalScore: 49,
    capped: true,
    causeNames: ['Ramp atau akses tanpa tangga'],
    reason:
      'Skor hitungan 85,8, dibatasi menjadi 49 karena Ramp atau akses tanpa tangga bernilai 29.',
  },
  {
    name: 'Ramp 30, lainnya 100',
    overrides: { ramp: 30 },
    computedScore: 86,
    finalScore: 86,
    capped: false,
    causeNames: [],
    reason: null,
  },
  {
    name: 'Semua 20',
    overrides: {
      parkir: 20,
      jalur: 20,
      ramp: 20,
      pintu: 20,
      koridor: 20,
      pintuRuangan: 20,
      antarlantai: 20,
      toilet: 20,
      rambu: 20,
    },
    computedScore: 20,
    finalScore: 20,
    capped: false,
    causeNames: [],
    reason: null,
  },
  {
    name: 'Toilet 0, lainnya 100',
    overrides: { toilet: 0 },
    computedScore: 85,
    finalScore: 85,
    capped: false,
    causeNames: [],
    reason: null,
  },
] as const;

const INDICATORS = [
  { key: 'parkir', name: 'Parkir disabilitas', weight: 8, stage: 1, isCritical: false },
  { key: 'jalur', name: 'Jalur ke gedung', weight: 12, stage: 1, isCritical: false },
  {
    key: 'ramp',
    name: 'Ramp atau akses tanpa tangga',
    weight: 20,
    stage: 2,
    isCritical: true,
  },
  {
    key: 'pintu',
    name: 'Pintu masuk utama',
    weight: 15,
    stage: 2,
    isCritical: true,
  },
  { key: 'koridor', name: 'Koridor', weight: 8, stage: 3, isCritical: false },
  { key: 'pintuRuangan', name: 'Pintu ruangan', weight: 7, stage: 3, isCritical: false },
  {
    key: 'antarlantai',
    name: 'Akses antarlantai',
    weight: 10,
    stage: 3,
    isCritical: false,
  },
  { key: 'toilet', name: 'Toilet disabilitas', weight: 15, stage: 4, isCritical: false },
  { key: 'rambu', name: 'Rambu dan informasi', weight: 5, stage: 4, isCritical: false },
] as const;

type IndicatorKey = (typeof INDICATORS)[number]['key'];

describe('Skor syarat kritis (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let auditorToken = '';
  let auditorId = '';
  let reporterId = '';
  let templateVersionId = '';
  let previousActiveVersionId: string | null = null;
  let previousActiveStatus: 'active' | null = null;
  const createdUserIds: string[] = [];
  const createdZoneIds: string[] = [];
  const createdIndicatorIds: string[] = [];
  const createdInstitutionIds: string[] = [];
  const createdReportIds: string[] = [];
  const createdAuditIds: string[] = [];
  const indicatorIdByKey = new Map<IndicatorKey, string>();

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
      previousActiveStatus = 'active';
      await prisma.checklistTemplateVersion.update({
        where: { id: previousActiveVersionId },
        data: { status: 'archived' },
      });
    }

    const runId = randomUUID();
    const auditor = await prisma.user.create({
      data: {
        email: `e2e-critical-auditor-${runId}@edutrax.test`,
        passwordHash: 'unused',
        fullName: 'Auditor Critical Score',
        role: 'auditor',
        status: 'active',
        auditorProfile: {
          create: {
            homeInstitutionId: null,
            verifiedAt: new Date(),
            verifiedBy: null,
          },
        },
      },
    });
    createdUserIds.push(auditor.id);
    auditorId = auditor.id;

    const rawToken = randomBytes(32).toString('base64url');
    auditorToken = rawToken;
    await prisma.session.create({
      data: {
        userId: auditor.id,
        tokenHash: createHash('sha256').update(rawToken).digest('hex'),
        expiresAt: new Date(Date.now() + SESSION_TTL_MS),
      },
    });

    const reporter = await prisma.user.create({
      data: {
        email: `e2e-critical-reporter-${runId}@edutrax.test`,
        passwordHash: 'unused',
        fullName: 'Pelapor Critical Score',
        role: 'user',
        status: 'active',
      },
    });
    createdUserIds.push(reporter.id);
    reporterId = reporter.id;

    const zone = await prisma.zone.create({
      data: {
        name: `Zona Critical Score ${runId}`,
        description: 'Zona uji syarat kritis',
        sortOrder: 1,
        isActive: true,
      },
    });
    createdZoneIds.push(zone.id);

    const indicatorNames: Record<IndicatorKey, string> = {
      parkir: INDICATORS[0].name,
      jalur: INDICATORS[1].name,
      ramp: INDICATORS[2].name,
      pintu: INDICATORS[3].name,
      koridor: INDICATORS[4].name,
      pintuRuangan: INDICATORS[5].name,
      antarlantai: INDICATORS[6].name,
      toilet: INDICATORS[7].name,
      rambu: INDICATORS[8].name,
    };

    for (const [index, definition] of INDICATORS.entries()) {
      const indicator = await prisma.indicator.create({
        data: {
          zoneId: zone.id,
          name: indicatorNames[definition.key],
          description: `Deskripsi ${definition.name}`,
          sortOrder: index + 1,
          isActive: true,
          isCritical: definition.isCritical,
        },
      });
      createdIndicatorIds.push(indicator.id);
      indicatorIdByKey.set(definition.key, indicator.id);
    }

    const latestVersion = await prisma.checklistTemplateVersion.aggregate({
      _max: { versionNumber: true },
    });
    const version = await prisma.checklistTemplateVersion.create({
      data: {
        versionNumber: (latestVersion._max.versionNumber ?? 0) + 1,
        status: 'active',
        createdBy: auditor.id,
        notes: 'Template uji syarat kritis',
        activatedAt: new Date(),
        weights: {
          create: INDICATORS.map((definition, index) => ({
            indicatorId: indicatorIdByKey.get(definition.key)!,
            zoneName: zone.name,
            zoneDescription: zone.description,
            zoneSortOrder: zone.sortOrder,
            indicatorName: indicatorNames[definition.key],
            indicatorDescription: `Deskripsi ${definition.name}`,
            indicatorSortOrder: index + 1,
            indicatorCritical: definition.isCritical,
            stage: definition.stage,
            weight: definition.weight,
          })),
        },
      },
    });
    templateVersionId = version.id;

    for (const [index, scenario] of SCENARIOS.entries()) {
      const institution = await prisma.institution.create({
        data: {
          name: `Institusi Critical ${index} ${runId}`,
          slug: `institusi-critical-${index}-${runId}`,
          address: `Jl. Critical ${index}`,
          city: 'Balikpapan',
          description: 'Institusi uji skor syarat kritis.',
          isActive: true,
        },
      });
      createdInstitutionIds.push(institution.id);

      const report = await prisma.report.create({
        data: {
          institutionId: institution.id,
          reporterId: reporter.id,
          description: `Laporan critical ${scenario.name}`,
          locationDetail: 'Lokasi uji critical',
          status: 'in_audit',
        },
      });
      createdReportIds.push(report.id);

      const audit = await prisma.audit.create({
        data: {
          reportId: report.id,
          institutionId: institution.id,
          leadAuditorId: auditor.id,
          monitorRequired: false,
          templateVersionId: templateVersionId,
          startedAt: new Date(),
        },
      });
      createdAuditIds.push(audit.id);

      const overrides = scenario.overrides as Partial<
        Record<IndicatorKey, number>
      >;
      for (const definition of INDICATORS) {
        const value = overrides[definition.key] ?? 100;
        await prisma.auditChecklistEntry.create({
          data: {
            auditId: audit.id,
            indicatorId: indicatorIdByKey.get(definition.key)!,
            stage: definition.stage,
            valueNumeric: value,
            finding: `Hasil ukur ${definition.name}: ${value}`,
          },
        });
      }
      await prisma.auditStageResult.createMany({
        data: [1, 2, 3, 4].map((stage) => ({
          auditId: audit.id,
          stage,
          completedAt: new Date(),
          completedBy: auditor.id,
        })),
      });
    }
  });

  afterAll(async () => {
    if (!prisma) {
      await app?.close();
      return;
    }
    const entityIds = [...createdAuditIds, ...createdReportIds, templateVersionId];
    await prisma.auditLog.deleteMany({
      where: {
        OR: [
          { actorId: { in: createdUserIds } },
          { entityId: { in: entityIds } },
        ],
      },
    });
    await prisma.exportLog.deleteMany({
      where: { auditId: { in: createdAuditIds } },
    });
    await prisma.scoreSnapshot.deleteMany({
      where: { auditId: { in: createdAuditIds } },
    });
    await prisma.auditStageResult.deleteMany({
      where: { auditId: { in: createdAuditIds } },
    });
    await prisma.auditChecklistEntry.deleteMany({
      where: { auditId: { in: createdAuditIds } },
    });
    await prisma.audit.deleteMany({
      where: { id: { in: createdAuditIds } },
    });
    await prisma.reportStatusHistory.deleteMany({
      where: { reportId: { in: createdReportIds } },
    });
    await prisma.report.deleteMany({
      where: { id: { in: createdReportIds } },
    });
    await prisma.checklistTemplateVersion.deleteMany({
      where: { id: templateVersionId },
    });
    if (previousActiveVersionId && previousActiveStatus === 'active') {
      await prisma.checklistTemplateVersion.updateMany({
        where: { id: previousActiveVersionId, status: 'archived' },
        data: { status: 'active' },
      });
    }
    await prisma.indicator.deleteMany({
      where: { id: { in: createdIndicatorIds } },
    });
    await prisma.zone.deleteMany({ where: { id: { in: createdZoneIds } } });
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

  it('menghitung skor sementara dan skor akhir sesuai syarat kritis', async () => {
    const cookie = `${SESSION_COOKIE}=${auditorToken}`;
    for (const [index, scenario] of SCENARIOS.entries()) {
      const auditId = createdAuditIds[index];
      const task = await request(app.getHttpServer())
        .get(`/auditor/tasks/${auditId}`)
        .set('Cookie', cookie)
        .expect(200);
      expect(task.body.task.scorePreview).toMatchObject({
        computedScore: scenario.computedScore,
        finalScore: scenario.finalScore,
        capped: scenario.capped,
      });
      expect(task.body.task.scorePreview.criticalIndicators).toHaveLength(
        scenario.causeNames.length,
      );
      if (scenario.reason) {
        expect(task.body.task.scorePreview.capReason).toBe(scenario.reason);
      }

      const published = await request(app.getHttpServer())
        .post(`/auditor/tasks/${auditId}/publish`)
        .set('Cookie', cookie)
        .expect(201);
      expect(published.body.scoreSnapshot).toMatchObject({
        totalScore: scenario.finalScore,
        computedScore: scenario.computedScore,
        capped: scenario.capped,
      });
      const stored = await prisma.scoreSnapshot.findUniqueOrThrow({
        where: { auditId },
      });
      expect(Number(stored.totalScore)).toBe(scenario.finalScore);
      expect(Number(stored.computedScore)).toBe(scenario.computedScore);
      expect(stored.criticalIndicatorIds).toHaveLength(
        scenario.causeNames.length,
      );
    }
  });

  it('menampilkan alasan pembatasan di detail institusi, CSV, dan PDF', async () => {
    const cookie = `${SESSION_COOKIE}=${auditorToken}`;
    const auditId = createdAuditIds[0];
    const institution = await prisma.institution.findFirstOrThrow({
      where: { audits: { some: { id: auditId } } },
    });
    const detail = await request(app.getHttpServer())
      .get(`/directory/institutions/${institution.slug}`)
      .expect(200);
    expect(detail.body.latestScore).toMatchObject({
      totalScore: 49,
      computedScore: 80,
      capped: true,
      capReason:
        'Skor hitungan 80, dibatasi menjadi 49 karena Ramp atau akses tanpa tangga bernilai 0.',
    });

    const csv = await request(app.getHttpServer())
      .get(`/audits/${auditId}/export?format=csv`)
      .set('Cookie', cookie)
      .expect(200);
    expect(csv.text).toContain('skor_hitungan');
    expect(csv.text).toContain('alasan_pembatasan');
    expect(csv.text).toContain('80.00');
    expect(csv.text).toContain('49.00');
    expect(csv.text).toContain(
      'Skor hitungan 80, dibatasi menjadi 49 karena Ramp atau akses tanpa tangga bernilai 0.',
    );

    const pdf = await request(app.getHttpServer())
      .get(`/audits/${auditId}/export?format=pdf`)
      .set('Cookie', cookie)
      .expect(200);
    const pdfText = (pdf.body as Buffer).toString('latin1');
    expect(pdfText).toContain('Skor total: 49,00 / 100');
    expect(pdfText).toContain('skor 100,00');
    expect(pdfText).toContain('Alasan pembatasan skor:');
    expect(pdfText).toContain('dibatasi menjadi 49');
    expect(pdfText).toContain('bernilai 0.');
    expect(pdfText).not.toContain('Skor total: 49.00');
  });

  it('tidak memuat alasan pembatasan untuk skor yang tidak dibatasi', async () => {
    const detail = await request(app.getHttpServer())
      .get(
        `/directory/institutions/${(
          await prisma.institution.findFirstOrThrow({
            where: {
              audits: { some: { id: createdAuditIds[5] } },
            },
          })
        ).slug}`,
      )
      .expect(200);
    expect(detail.body.latestScore).toMatchObject({
      totalScore: 85,
      computedScore: 85,
      capped: false,
      capReason: null,
    });
  });

  it('menerbitkan skor 49 untuk audit bermonitor dengan ramp 0 setelah disetujui monitor', async () => {
    const runId = randomUUID();
    const monitor = await prisma.user.create({
      data: {
        email: `e2e-critical-monitor-${runId}@edutrax.test`,
        passwordHash: 'unused',
        fullName: 'Monitor Critical Score',
        role: 'auditor',
        status: 'active',
        auditorProfile: {
          create: {
            homeInstitutionId: null,
            verifiedAt: new Date(),
            verifiedBy: null,
          },
        },
      },
    });
    createdUserIds.push(monitor.id);
    const monitorToken = randomBytes(32).toString('base64url');
    await prisma.session.create({
      data: {
        userId: monitor.id,
        tokenHash: createHash('sha256').update(monitorToken).digest('hex'),
        expiresAt: new Date(Date.now() + SESSION_TTL_MS),
      },
    });

    const institution = await prisma.institution.create({
      data: {
        name: `Institusi Monitor Critical ${runId}`,
        slug: `institusi-monitor-critical-${runId}`,
        address: 'Jl. Monitor Critical',
        city: 'Balikpapan',
        description: 'Institusi uji publikasi skor setelah persetujuan monitor.',
        isActive: true,
      },
    });
    createdInstitutionIds.push(institution.id);

    const report = await prisma.report.create({
      data: {
        institutionId: institution.id,
        reporterId,
        description: 'Laporan bermonitor dengan ramp bernilai nol',
        locationDetail: 'Lokasi uji monitor critical',
        status: 'pending_monitor',
      },
    });
    createdReportIds.push(report.id);

    const audit = await prisma.audit.create({
      data: {
        reportId: report.id,
        institutionId: institution.id,
        leadAuditorId: auditorId,
        monitorAuditorId: monitor.id,
        monitorRequired: true,
        templateVersionId,
        startedAt: new Date(),
        completedAt: new Date(),
      },
    });
    createdAuditIds.push(audit.id);

    for (const definition of INDICATORS) {
      await prisma.auditChecklistEntry.create({
        data: {
          auditId: audit.id,
          indicatorId: indicatorIdByKey.get(definition.key)!,
          stage: definition.stage,
          valueNumeric: definition.key === 'ramp' ? 0 : 100,
          finding: `Hasil ukur ${definition.name}`,
        },
      });
    }
    await prisma.auditStageResult.createMany({
      data: [1, 2, 3, 4].map((stage) => ({
        auditId: audit.id,
        stage,
        completedAt: new Date(),
        completedBy: auditorId,
      })),
    });

    const publicBeforeApprove = await request(app.getHttpServer())
      .get(`/directory/institutions/${institution.slug}`)
      .expect(200);
    expect(publicBeforeApprove.body.latestScore).toBeNull();

    const approved = await request(app.getHttpServer())
      .post(`/auditor/tasks/${audit.id}/monitor-decision`)
      .set('Cookie', `${SESSION_COOKIE}=${monitorToken}`)
      .send({ decision: 'approve' })
      .expect(201);
    expect(approved.body).toMatchObject({
      status: 'published',
      scoreSnapshot: {
        totalScore: 49,
        computedScore: 80,
        capped: true,
        capReason:
          'Skor hitungan 80, dibatasi menjadi 49 karena Ramp atau akses tanpa tangga bernilai 0.',
      },
    });

    const stored = await prisma.scoreSnapshot.findUniqueOrThrow({
      where: { auditId: audit.id },
    });
    expect(Number(stored.totalScore)).toBe(49);
    expect(Number(stored.computedScore)).toBe(80);
    expect(stored.criticalIndicatorIds).toEqual([
      indicatorIdByKey.get('ramp'),
    ]);

    const publicAfterApprove = await request(app.getHttpServer())
      .get(`/directory/institutions/${institution.slug}`)
      .expect(200);
    expect(publicAfterApprove.body.latestScore).toMatchObject({
      totalScore: 49,
      computedScore: 80,
      capped: true,
      capReason:
        'Skor hitungan 80, dibatasi menjadi 49 karena Ramp atau akses tanpa tangga bernilai 0.',
    });
  });
});
