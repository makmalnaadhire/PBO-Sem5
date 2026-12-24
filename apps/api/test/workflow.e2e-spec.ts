import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.util.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  ReportMediaStorageService,
  type ValidatedReportMedia,
} from '../src/reports/report-media-storage.service.js';

const PNG_BUFFER = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from('edutrax-workflow-evidence'),
]);

type AuthAgent = request.Agent & {
  id: string;
  email: string;
  fullName: string;
};

describe('Audit assignment, execution, scoring, publication, and export (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let mediaStorage: ReportMediaStorageService;
  let adminAgent: AuthAgent;
  let voterAgent: AuthAgent;
  let reporterAgent: AuthAgent;
  let leadExternalAgent: AuthAgent;
  let leadInternalTwoAgent: AuthAgent;
  let monitorIndependentAgent: AuthAgent;
  let monitorAffiliatedAgent: AuthAgent;
  let auditorOtherAgent: AuthAgent;
  let adminId: string;
  let reporterId: string;
  let targetOneInstitutionId: string;
  let targetTwoInstitutionId: string;
  let otherInstitutionId: string;
  let templateVersionId: string;
  let templateVersionNumber: number;
  let zoneOneId: string;
  let zoneTwoId: string;
  let indicatorOneId: string;
  let indicatorTwoId: string;
  let indicatorThreeId: string;
  let indicatorFourId: string;
  let queueHigh: { reportId: string; mediaId: string };
  let queueOld: { reportId: string; mediaId: string };
  let queueLow: { reportId: string; mediaId: string };
  let queueRace: { reportId: string; mediaId: string };
  let monitorIndependentId: string;
  let noMonitorAuditId: string;
  let monitoredAuditId: string;
  let raceAuditId: string;
  let previousActiveVersionId: string | null = null;
  const runId = randomUUID();
  let reporterEmail = '';
  const reporterFullName = 'Pelapor Workflow E2E';
  const createdUserIds: string[] = [];
  const createdInstitutionIds: string[] = [];
  const createdReportIds: string[] = [];
  const createdVersionIds: string[] = [];
  const createdAuditIds: string[] = [];
  const createdZoneIds: string[] = [];
  const createdIndicatorIds: string[] = [];
  const savedMediaKeys: string[] = [];

  const uniqueEmail = (prefix: string) =>
    `e2e-workflow-${prefix}-${randomUUID()}@edutrax.test`;

  async function createUser(
    fullName: string,
    role: 'user' | 'auditor' | 'admin',
    password: string,
    status: 'active' | 'pending' = 'active',
  ) {
    const email = uniqueEmail(role);
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: await hashPassword(password),
        fullName,
        role,
        status,
      },
    });
    createdUserIds.push(user.id);
    return { user, email, password, fullName };
  }

  async function loginUser(
    user: { id: string; email: string; fullName: string },
    password: string,
  ): Promise<AuthAgent> {
    const agent = request.agent(app.getHttpServer()) as AuthAgent;
    await agent.post('/auth/login').send({ email: user.email, password }).expect(200);
    agent.id = user.id;
    agent.email = user.email;
    agent.fullName = user.fullName;
    return agent;
  }

  async function createAuditor(
    fullName: string,
    password: string,
    homeInstitutionId: string | null,
    status: 'active' | 'pending' = 'active',
  ) {
    const { user, email, fullName: name } = await createUser(
      fullName,
      'auditor',
      password,
      status,
    );
    await prisma.auditorProfile.create({
      data: {
        userId: user.id,
        homeInstitutionId,
        ...(status === 'active'
          ? { verifiedBy: adminId, verifiedAt: new Date() }
          : {}),
      },
    });
    return loginUser({ id: user.id, email, fullName: name }, password);
  }

  async function createReportFixture(opts: {
    institutionId: string;
    description: string;
    upvotes?: number;
    createdAt?: Date;
    withMedia?: boolean;
  }) {
    const report = await prisma.report.create({
      data: {
        institutionId: opts.institutionId,
        reporterId,
        description: opts.description,
        locationDetail: `Lokasi ${opts.description}`,
        status: 'submitted',
        upvoteCount: opts.upvotes ?? 0,
        ...(opts.createdAt ? { createdAt: opts.createdAt } : {}),
      },
    });
    createdReportIds.push(report.id);
    await prisma.reportStatusHistory.create({
      data: {
        reportId: report.id,
        fromStatus: null,
        toStatus: 'submitted',
        changedBy: reporterId,
        reason: null,
      },
    });
    let mediaId = '';
    if (opts.withMedia) {
      const validated: ValidatedReportMedia = {
        buffer: PNG_BUFFER,
        mimeType: 'image/png',
        extension: 'png',
        originalName: `bukti-${report.id.slice(0, 8)}.png`,
        sizeBytes: PNG_BUFFER.length,
        sortOrder: 0,
      };
      const [saved] = await mediaStorage.saveAll([validated]);
      savedMediaKeys.push(saved.storageKey);
      const media = await prisma.reportMedia.create({
        data: {
          reportId: report.id,
          storageKey: saved.storageKey,
          originalName: validated.originalName,
          mimeType: validated.mimeType,
          sizeBytes: validated.sizeBytes,
          sortOrder: 0,
        },
      });
      mediaId = media.id;
    }
    return { reportId: report.id, mediaId };
  }

  function entriesFor(indicatorId: string, value: number, finding?: string) {
    return {
      entries: [
        {
          indicatorId,
          valueNumeric: value,
          ...(finding ? { finding } : {}),
        },
      ],
    };
  }

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
    mediaStorage = app.get(ReportMediaStorageService);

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
    }

    const admin = await createUser('Admin Workflow E2E', 'admin', 'AdminWorkflow123!');
    adminId = admin.user.id;
    adminAgent = await loginUser(admin.user, admin.password);

    const reporter = await createUser(
      reporterFullName,
      'user',
      'ReporterWorkflow123!',
    );
    reporterId = reporter.user.id;
    reporterEmail = reporter.email;
    reporterAgent = await loginUser(reporter.user, reporter.password);

    const voter = await createUser('Voter Workflow E2E', 'user', 'VoterWorkflow123!');
    voterAgent = await loginUser(voter.user, voter.password);

    const targetOne = await prisma.institution.create({
      data: {
        name: `Institusi Audit Satu ${runId}`,
        slug: `institusi-audit-satu-${runId}`,
        address: 'Jl. Audit Satu',
        city: 'Balikpapan',
        description: 'Institusi sasaran audit tanpa monitor.',
        isActive: true,
      },
    });
    targetOneInstitutionId = targetOne.id;
    createdInstitutionIds.push(targetOne.id);
    const targetTwo = await prisma.institution.create({
      data: {
        name: `Institusi Audit Dua ${runId}`,
        slug: `institusi-audit-dua-${runId}`,
        address: 'Jl. Audit Dua',
        city: 'Balikpapan',
        description: 'Institusi sasaran audit dengan monitor.',
        isActive: true,
      },
    });
    targetTwoInstitutionId = targetTwo.id;
    createdInstitutionIds.push(targetTwo.id);
    const otherInstitution = await prisma.institution.create({
      data: {
        name: `Institusi Lain ${runId}`,
        slug: `institusi-lain-${runId}`,
        address: 'Jl. Audit Lain',
        city: 'Balikpapan',
        description: 'Institusi afiliasi auditor lain.',
        isActive: true,
      },
    });
    otherInstitutionId = otherInstitution.id;
    createdInstitutionIds.push(otherInstitution.id);

    leadExternalAgent = await createAuditor(
      'Lead Eksternal Workflow',
      'LeadExternal123!',
      null,
    );
    leadInternalTwoAgent = await createAuditor(
      'Lead Internal Dua Workflow',
      'LeadInternal2123!',
      targetTwoInstitutionId,
    );
    monitorIndependentAgent = await createAuditor(
      'Monitor Independen Workflow',
      'MonitorIndep123!',
      null,
    );
    monitorIndependentId = monitorIndependentAgent.id;
    monitorAffiliatedAgent = await createAuditor(
      'Monitor Terafiliasi Workflow',
      'MonitorAffil123!',
      targetTwoInstitutionId,
    );
    auditorOtherAgent = await createAuditor(
      'Auditor Lain Workflow',
      'AuditorOther123!',
      otherInstitutionId,
    );
    await createAuditor(
      'Auditor Pending Workflow',
      'AuditorPending123!',
      null,
      'pending',
    );

    const zoneOne = await prisma.zone.create({
      data: {
        name: `Zona Masuk ${runId}`,
        description: 'Akses masuk bangunan',
        sortOrder: 1,
        isActive: true,
      },
    });
    zoneOneId = zoneOne.id;
    createdZoneIds.push(zoneOne.id);
    const zoneTwo = await prisma.zone.create({
      data: {
        name: `Zona Dalam ${runId}`,
        description: 'Sirkulasi dalam bangunan',
        sortOrder: 2,
        isActive: true,
      },
    });
    zoneTwoId = zoneTwo.id;
    createdZoneIds.push(zoneTwo.id);

    const indicatorOne = await prisma.indicator.create({
      data: {
        zoneId: zoneOneId,
        name: `Lebar pintu ${runId}`,
        description: 'Lebar bersih bukaan pintu',
        sortOrder: 1,
        isActive: true,
      },
    });
    indicatorOneId = indicatorOne.id;
    createdIndicatorIds.push(indicatorOne.id);
    const indicatorTwo = await prisma.indicator.create({
      data: {
        zoneId: zoneOneId,
        name: `Ramp ${runId}`,
        description: 'Kemiringan ramp',
        sortOrder: 2,
        isActive: true,
      },
    });
    indicatorTwoId = indicatorTwo.id;
    createdIndicatorIds.push(indicatorTwo.id);
    const indicatorThree = await prisma.indicator.create({
      data: {
        zoneId: zoneTwoId,
        name: `Lorong ${runId}`,
        description: 'Kelebaran lorong',
        sortOrder: 1,
        isActive: true,
      },
    });
    indicatorThreeId = indicatorThree.id;
    createdIndicatorIds.push(indicatorThree.id);
    const indicatorFour = await prisma.indicator.create({
      data: {
        zoneId: zoneTwoId,
        name: `Toilet ${runId}`,
        description: 'Toilet aksesibel',
        sortOrder: 2,
        isActive: true,
      },
    });
    indicatorFourId = indicatorFour.id;
    createdIndicatorIds.push(indicatorFour.id);

    const latestVersion = await prisma.checklistTemplateVersion.aggregate({
      _max: { versionNumber: true },
    });
    const weightRows = [
      {
        zoneName: zoneOne.name,
        zoneDescription: zoneOne.description,
        zoneSortOrder: zoneOne.sortOrder,
        indicatorName: indicatorOne.name,
        indicatorDescription: indicatorOne.description,
        indicatorSortOrder: indicatorOne.sortOrder,
        stage: 1,
        weight: 2,
      },
      {
        zoneName: zoneOne.name,
        zoneDescription: zoneOne.description,
        zoneSortOrder: zoneOne.sortOrder,
        indicatorName: indicatorTwo.name,
        indicatorDescription: indicatorTwo.description,
        indicatorSortOrder: indicatorTwo.sortOrder,
        stage: 2,
        weight: 1,
      },
      {
        zoneName: zoneTwo.name,
        zoneDescription: zoneTwo.description,
        zoneSortOrder: zoneTwo.sortOrder,
        indicatorName: indicatorThree.name,
        indicatorDescription: indicatorThree.description,
        indicatorSortOrder: indicatorThree.sortOrder,
        stage: 3,
        weight: 1,
      },
      {
        zoneName: zoneTwo.name,
        zoneDescription: zoneTwo.description,
        zoneSortOrder: zoneTwo.sortOrder,
        indicatorName: indicatorFour.name,
        indicatorDescription: indicatorFour.description,
        indicatorSortOrder: indicatorFour.sortOrder,
        stage: 4,
        weight: 2,
      },
    ];
    const version = await prisma.checklistTemplateVersion.create({
      data: {
        versionNumber: (latestVersion._max.versionNumber ?? 0) + 1,
        status: 'active',
        createdBy: adminId,
        notes: 'Template workflow E2E',
        activatedAt: new Date(),
        weights: {
          create: weightRows.map((row, index) => ({
            ...row,
            indicatorId: [
              indicatorOneId,
              indicatorTwoId,
              indicatorThreeId,
              indicatorFourId,
            ][index],
          })),
        },
      },
    });
    templateVersionId = version.id;
    templateVersionNumber = version.versionNumber;
    createdVersionIds.push(version.id);

    queueHigh = await createReportFixture({
      institutionId: targetOneInstitutionId,
      description: `Laporan antrean tinggi ${runId}`,
      upvotes: 5,
      createdAt: new Date(Date.now() - 10_000),
      withMedia: true,
    });
    queueOld = await createReportFixture({
      institutionId: targetTwoInstitutionId,
      description: `Laporan antrean lama ${runId}`,
      upvotes: 2,
      createdAt: new Date(Date.now() - 120_000),
      withMedia: true,
    });
    queueLow = await createReportFixture({
      institutionId: targetOneInstitutionId,
      description: `Laporan antrean rendah ${runId}`,
      upvotes: 2,
      createdAt: new Date(Date.now() - 30_000),
      withMedia: true,
    });
    queueRace = await createReportFixture({
      institutionId: targetOneInstitutionId,
      description: `Laporan antrean race ${runId}`,
      upvotes: 0,
      createdAt: new Date(Date.now() - 5_000),
      withMedia: true,
    });
  });

  afterAll(async () => {
    if (!prisma) {
      await app?.close();
      return;
    }
    const reportsMedia = await prisma.reportMedia.findMany({
      where: { reportId: { in: createdReportIds } },
      select: { storageKey: true },
    });
    await mediaStorage
      .removeMany([
        ...new Set([
          ...savedMediaKeys,
          ...reportsMedia.map((item) => item.storageKey),
        ]),
      ])
      .catch(() => undefined);

    const reportAudits = await prisma.audit.findMany({
      where: { reportId: { in: createdReportIds } },
      select: { id: true },
    });
    for (const item of reportAudits) {
      if (!createdAuditIds.includes(item.id)) {
        createdAuditIds.push(item.id);
      }
    }

    await prisma.auditLog.deleteMany({
      where: {
        OR: [
          { actorId: { in: createdUserIds } },
          {
            entityId: {
              in: [
                ...createdUserIds,
                ...createdReportIds,
                ...createdVersionIds,
                ...createdZoneIds,
                ...createdIndicatorIds,
                ...createdAuditIds,
              ],
            },
          },
        ],
      },
    });
    await prisma.exportLog.deleteMany({
      where: {
        OR: [
          { actorId: { in: createdUserIds } },
          { auditId: { in: createdAuditIds } },
        ],
      },
    });
    await prisma.scoreSnapshot.deleteMany({
      where: {
        OR: [
          { auditId: { in: createdAuditIds } },
          { institutionId: { in: createdInstitutionIds } },
        ],
      },
    });
    await prisma.monitorNote.deleteMany({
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
    await prisma.moderationAction.deleteMany({
      where: { reportId: { in: createdReportIds } },
    });
    await prisma.reportStatusHistory.deleteMany({
      where: { reportId: { in: createdReportIds } },
    });
    await prisma.reportUpvote.deleteMany({
      where: { reportId: { in: createdReportIds } },
    });
    await prisma.reportMedia.deleteMany({
      where: { reportId: { in: createdReportIds } },
    });
    await prisma.report.deleteMany({
      where: { id: { in: createdReportIds } },
    });
    await prisma.checklistTemplateVersion.deleteMany({
      where: { id: { in: [...new Set(createdVersionIds)] } },
    });
    if (previousActiveVersionId) {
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

  it('menampilkan antrean terurut upvote/terlama dan menegakkan aturan penugasan (ADM-03–05, AC-ASG-01–05)', async () => {
    await request(app.getHttpServer()).get('/admin/audits').expect(401);
    await voterAgent.get('/admin/audits').expect(403);
    await leadExternalAgent.get('/admin/audits').expect(403);

    const overview = await adminAgent.get('/admin/audits').expect(200);
    expect(overview.body.activeTemplate).toMatchObject({
      id: templateVersionId,
      itemCount: 4,
    });
    const fixtureIds = new Set([
      queueHigh.reportId,
      queueOld.reportId,
      queueLow.reportId,
      queueRace.reportId,
    ]);
    const orderedQueue = overview.body.queue
      .map((item: { id: string }) => item.id)
      .filter((id: string) => fixtureIds.has(id));
    expect(orderedQueue).toEqual([
      queueHigh.reportId,
      queueOld.reportId,
      queueLow.reportId,
      queueRace.reportId,
    ]);
    expect(
      overview.body.auditors.some(
        (row: { userId: string }) => row.userId === monitorIndependentId,
      ),
    ).toBe(true);

    const invalidPayload = {
      reportId: queueOld.reportId,
      leadAuditorId: leadInternalTwoAgent.id,
    };
    const missingMonitor = await adminAgent
      .post('/admin/audits/assign')
      .send(invalidPayload)
      .expect(400);
    expect(missingMonitor.body.code).toBe('MONITOR_REQUIRED');

    for (const monitorAuditorId of [
      leadInternalTwoAgent.id,
      monitorAffiliatedAgent.id,
      null,
    ]) {
      if (monitorAuditorId === null) {
        continue;
      }
      const invalidMonitor = await adminAgent
        .post('/admin/audits/assign')
        .send({ ...invalidPayload, monitorAuditorId })
        .expect(400);
      expect(invalidMonitor.body.code).toBe('INVALID_MONITOR_AUDITOR');
    }
    const pendingAuditor = await prisma.user.findFirstOrThrow({
      where: { role: 'auditor', status: 'pending' },
      select: { id: true },
    });
    const pendingMonitor = await adminAgent
      .post('/admin/audits/assign')
      .send({ ...invalidPayload, monitorAuditorId: pendingAuditor.id })
      .expect(400);
    expect(pendingMonitor.body.code).toBe('INVALID_MONITOR_AUDITOR');

    const invalidLead = await adminAgent
      .post('/admin/audits/assign')
      .send({
        reportId: queueOld.reportId,
        leadAuditorId: pendingAuditor.id,
      })
      .expect(400);
    expect(invalidLead.body.code).toBe('INVALID_LEAD_AUDITOR');

    const monitorNotAllowed = await adminAgent
      .post('/admin/audits/assign')
      .send({
        reportId: queueHigh.reportId,
        leadAuditorId: leadExternalAgent.id,
        monitorAuditorId: monitorIndependentId,
      })
      .expect(400);
    expect(monitorNotAllowed.body.code).toBe('MONITOR_NOT_ALLOWED');

    const assigned = await adminAgent
      .post('/admin/audits/assign')
      .send({
        reportId: queueHigh.reportId,
        leadAuditorId: leadExternalAgent.id,
      })
      .expect(201);
    noMonitorAuditId = assigned.body.audit.id;
    createdAuditIds.push(noMonitorAuditId);
    expect(assigned.body.audit).toMatchObject({
      reportId: queueHigh.reportId,
      monitorRequired: false,
      templateVersionId,
      report: { status: 'assigned' },
      leadAuditor: { userId: leadExternalAgent.id },
      monitorAuditor: null,
    });

    const storedReport = await prisma.report.findUniqueOrThrow({
      where: { id: queueHigh.reportId },
      include: { audit: true },
    });
    expect(storedReport.status).toBe('assigned');
    expect(storedReport.audit?.id).toBe(noMonitorAuditId);
    expect(
      await prisma.reportStatusHistory.count({
        where: {
          reportId: queueHigh.reportId,
          fromStatus: 'submitted',
          toStatus: 'assigned',
        },
      }),
    ).toBe(1);
    expect(
      await prisma.auditLog.count({
        where: {
          actorId: adminId,
          action: 'audit.assigned',
          entityId: noMonitorAuditId,
        },
      }),
    ).toBe(1);

    const closedUpvote = await voterAgent
      .post(`/reports/${queueHigh.reportId}/upvote`)
      .expect(409);
    expect(closedUpvote.body.code).toBe('UPVOTE_CLOSED');

    const secondAssign = await adminAgent
      .post('/admin/audits/assign')
      .send({
        reportId: queueHigh.reportId,
        leadAuditorId: leadExternalAgent.id,
      })
      .expect(409);
    expect(secondAssign.body.code).toBe('REPORT_NOT_ASSIGNABLE');

    const tasks = await leadExternalAgent.get('/auditor/tasks').expect(200);
    expect(
      tasks.body.tasks.find((task: { id: string }) => task.id === noMonitorAuditId),
    ).toMatchObject({
      role: 'lead',
      reportStatus: 'assigned',
      institution: { id: targetOneInstitutionId },
    });
    const monitorTasks = await monitorIndependentAgent
      .get('/auditor/tasks')
      .expect(200);
    expect(
      monitorTasks.body.tasks.some(
        (task: { id: string }) => task.id === noMonitorAuditId,
      ),
    ).toBe(false);

    const raceResponses = await Promise.all([
      adminAgent.post('/admin/audits/assign').send({
        reportId: queueRace.reportId,
        leadAuditorId: leadExternalAgent.id,
      }),
      adminAgent.post('/admin/audits/assign').send({
        reportId: queueRace.reportId,
        leadAuditorId: leadExternalAgent.id,
      }),
    ]);
    const raceStatuses = raceResponses
      .map((response) => response.status)
      .sort((a, b) => a - b);
    expect(raceStatuses).toEqual([201, 409]);
    const raceWinner = raceResponses.find((response) => response.status === 201);
    if (!raceWinner) {
      throw new Error('Expected one assignment request to succeed');
    }
    raceAuditId = raceWinner.body.audit.id as string;
    createdAuditIds.push(raceAuditId);
    expect(
      await prisma.audit.count({ where: { reportId: queueRace.reportId } }),
    ).toBe(1);

    const monitoredAssigned = await adminAgent
      .post('/admin/audits/assign')
      .send({
        reportId: queueOld.reportId,
        leadAuditorId: leadInternalTwoAgent.id,
        monitorAuditorId: monitorIndependentId,
      })
      .expect(201);
    monitoredAuditId = monitoredAssigned.body.audit.id;
    createdAuditIds.push(monitoredAuditId);
    expect(monitoredAssigned.body.audit).toMatchObject({
      monitorRequired: true,
      monitorAuditor: { userId: monitorIndependentId },
      report: { status: 'assigned' },
    });
  });

  it('menjalankan audit tanpa monitor, menghitung skor, publikasi, dan ekspor resmi (AUD-01–03, SCR-01/03, EXP-01–02)', async () => {
    const unauthorizedTask = await auditorOtherAgent
      .get(`/auditor/tasks/${noMonitorAuditId}`)
      .expect(403);
    expect(unauthorizedTask.body.code).toBe('AUDIT_ACCESS_DENIED');
    const unauthorizedMedia = await auditorOtherAgent
      .get(`/auditor/tasks/${noMonitorAuditId}/media/${queueHigh.mediaId}`)
      .expect(403);
    expect(unauthorizedMedia.body.code).toBe('AUDIT_ACCESS_DENIED');

    const taskDetail = await leadExternalAgent
      .get(`/auditor/tasks/${noMonitorAuditId}`)
      .expect(200);
    const task = taskDetail.body.task;
    expect(task).toMatchObject({
      id: noMonitorAuditId,
      role: 'lead',
      monitorRequired: false,
      report: { id: queueHigh.reportId, status: 'assigned' },
      institution: { id: targetOneInstitutionId },
    });
    expect(task.report.media).toHaveLength(1);
    expect(task.template.items).toHaveLength(4);
    expect(task.template.items.map((item: { stage: number }) => item.stage)).toEqual([
      1, 2, 3, 4,
    ]);
    const taskText = JSON.stringify(taskDetail.body);
    expect(taskText).not.toContain(reporterEmail);
    expect(taskText).not.toContain(reporterFullName);
    expect(taskText).not.toContain(reporterId);

    const mediaUrl = task.report.media[0].url as string;
    const mediaResponse = await leadExternalAgent
      .get(mediaUrl.replace(/^\/api/, ''))
      .expect(200);
    expect(mediaResponse.headers['content-type']).toContain('image/png');
    expect(Buffer.compare(mediaResponse.body as Buffer, PNG_BUFFER)).toBe(0);

    const acceptTooEarly = await leadExternalAgent
      .post(`/auditor/tasks/${noMonitorAuditId}/review`)
      .send({ action: 'accept' })
      .expect(409);
    expect(acceptTooEarly.body.code).toBe('REPORT_NOT_REVIEWABLE');

    const started = await leadExternalAgent
      .post(`/auditor/tasks/${noMonitorAuditId}/review`)
      .send({ action: 'start' })
      .expect(201);
    expect(started.body.status).toBe('in_review');
    const storedAfterStart = await prisma.audit.findUniqueOrThrow({
      where: { id: noMonitorAuditId },
      select: { startedAt: true },
    });
    expect(storedAfterStart.startedAt).not.toBeNull();

    const rejectWithoutReason = await leadExternalAgent
      .post(`/auditor/tasks/${noMonitorAuditId}/review`)
      .send({ action: 'reject' })
      .expect(400);
    expect(rejectWithoutReason.body.code).toBe('VALIDATION_ERROR');
    expect(rejectWithoutReason.body.fieldErrors.reason).toBeDefined();

    const accepted = await leadExternalAgent
      .post(`/auditor/tasks/${noMonitorAuditId}/review`)
      .send({ action: 'accept' })
      .expect(201);
    expect(accepted.body.status).toBe('in_audit');
    expect(
      await prisma.auditLog.count({
        where: {
          actorId: leadExternalAgent.id,
          action: 'audit.review_started',
          entityId: noMonitorAuditId,
        },
      }),
    ).toBe(1);
    expect(
      await prisma.auditLog.count({
        where: {
          actorId: leadExternalAgent.id,
          action: 'audit.review_accepted',
          entityId: noMonitorAuditId,
        },
      }),
    ).toBe(1);

    const missingEntry = await leadExternalAgent
      .put(`/auditor/tasks/${noMonitorAuditId}/stages/1`)
      .send({ entries: [] })
      .expect(400);
    expect(missingEntry.body.code).toBe('MISSING_STAGE_ENTRY');

    const unknownIndicator = await leadExternalAgent
      .put(`/auditor/tasks/${noMonitorAuditId}/stages/1`)
      .send(entriesFor(indicatorTwoId, 80))
      .expect(400);
    expect(unknownIndicator.body.code).toBe('UNKNOWN_STAGE_INDICATOR');

    const duplicateEntry = await leadExternalAgent
      .put(`/auditor/tasks/${noMonitorAuditId}/stages/1`)
      .send({
        entries: [
          { indicatorId: indicatorOneId, valueNumeric: 80 },
          { indicatorId: indicatorOneId, valueNumeric: 90 },
        ],
      })
      .expect(400);
    expect(duplicateEntry.body.code).toBe('DUPLICATE_CHECKLIST_ENTRY');

    const invalidValue = await leadExternalAgent
      .put(`/auditor/tasks/${noMonitorAuditId}/stages/1`)
      .send(entriesFor(indicatorOneId, 101))
      .expect(400);
    expect(invalidValue.body.code).toBe('VALIDATION_ERROR');
    expect(
      await prisma.auditChecklistEntry.count({
        where: { auditId: noMonitorAuditId },
      }),
    ).toBe(0);

    for (const [stage, indicatorId, value, finding] of [
      [1, indicatorOneId, 80, 'Jalur sempit'],
      [2, indicatorTwoId, 60, 'Ramp curam'],
      [3, indicatorThreeId, 90, 'Lorong cukup'],
    ] as const) {
      const savedStage = await leadExternalAgent
        .put(`/auditor/tasks/${noMonitorAuditId}/stages/${stage}`)
        .send(entriesFor(indicatorId, value, finding))
        .expect(200);
      expect(savedStage.body.stage).toMatchObject({
        stage,
        completed: true,
        entriesCount: 1,
        reportStatus: 'in_audit',
        snapshot: null,
      });
    }

    const reportBeforeStageFour = await prisma.report.findUniqueOrThrow({
      where: { id: queueHigh.reportId },
    });
    expect(reportBeforeStageFour.status).toBe('in_audit');
    expect(
      await prisma.scoreSnapshot.count({ where: { auditId: noMonitorAuditId } }),
    ).toBe(0);

    const beforePublishExport = await leadExternalAgent
      .get(`/audits/${noMonitorAuditId}/export?format=csv`)
      .expect(409);
    expect(beforePublishExport.body.code).toBe('EXPORT_NOT_AVAILABLE');

    const finalStage = await leadExternalAgent
      .put(`/auditor/tasks/${noMonitorAuditId}/stages/4`)
      .send(entriesFor(indicatorFourId, 70, 'Ramp rusak'))
      .expect(200);
    expect(finalStage.body.stage).toMatchObject({
      stage: 4,
      reportStatus: 'in_audit',
      snapshot: null,
    });

    const reportAwaitingPublish = await prisma.report.findUniqueOrThrow({
      where: { id: queueHigh.reportId },
    });
    expect(reportAwaitingPublish.status).toBe('in_audit');
    expect(
      await prisma.scoreSnapshot.count({ where: { auditId: noMonitorAuditId } }),
    ).toBe(0);
    const publicBeforePublish = await request(app.getHttpServer())
      .get(`/directory/institutions/institusi-audit-satu-${runId}`)
      .expect(200);
    expect(publicBeforePublish.body.latestScore).toBeNull();
    const exportBeforePublish = await leadExternalAgent
      .get(`/audits/${noMonitorAuditId}/export?format=csv`)
      .expect(409);
    expect(exportBeforePublish.body.code).toBe('EXPORT_NOT_AVAILABLE');

    const stagedCompletionTime = new Date(Date.now() - 24 * 60 * 60 * 1000);
    await prisma.auditStageResult.updateMany({
      where: { auditId: noMonitorAuditId },
      data: { completedAt: stagedCompletionTime },
    });

    const nonLeadPublish = await auditorOtherAgent
      .post(`/auditor/tasks/${noMonitorAuditId}/publish`)
      .expect(403);
    expect(nonLeadPublish.body.code).toBe('AUDIT_ACCESS_DENIED');
    const leadPublish = await leadExternalAgent
      .post(`/auditor/tasks/${noMonitorAuditId}/publish`)
      .expect(201);
    expect(leadPublish.body).toMatchObject({
      status: 'published',
      scoreSnapshot: { totalScore: 75 },
    });
    const secondPublish = await leadExternalAgent
      .post(`/auditor/tasks/${noMonitorAuditId}/publish`)
      .expect(409);
    expect(secondPublish.body.code).toBe('TASK_NOT_PUBLISHABLE');
    expect(
      await prisma.auditLog.count({
        where: {
          actorId: leadExternalAgent.id,
          action: 'audit.stage_saved',
          entityId: noMonitorAuditId,
        },
      }),
    ).toBe(4);
    expect(
      await prisma.auditLog.count({
        where: {
          actorId: leadExternalAgent.id,
          action: 'audit.published_by_lead',
          entityId: noMonitorAuditId,
        },
      }),
    ).toBe(1);

    const publishedReport = await prisma.report.findUniqueOrThrow({
      where: { id: queueHigh.reportId },
    });
    expect(publishedReport.status).toBe('published');
    const snapshot = await prisma.scoreSnapshot.findUniqueOrThrow({
      where: { auditId: noMonitorAuditId },
      include: { items: true },
    });
    expect(Number(snapshot.totalScore)).toBe(75);
    const publishedNoMonitorTask = await leadExternalAgent
      .get(`/auditor/tasks/${noMonitorAuditId}`)
      .expect(200);
    expect(publishedNoMonitorTask.body.task.completedAt).toBe(
      stagedCompletionTime.toISOString(),
    );
    expect(
      new Date(publishedNoMonitorTask.body.task.completedAt).getTime(),
    ).toBeLessThan(new Date(snapshot.publishedAt).getTime());
    const noMonitorAuditDateLabel = `${new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'long',
      timeStyle: 'short',
      timeZone: 'Asia/Makassar',
    }).format(stagedCompletionTime)} WITA`;
    expect(snapshot.items).toHaveLength(4);
    const snapshotItemOne = snapshot.items.find(
      (item) => item.indicatorId === indicatorOneId,
    );
    expect(snapshotItemOne).toMatchObject({
      indicatorName: `Lebar pintu ${runId}`,
      finding: 'Jalur sempit',
    });
    expect(Number(snapshotItemOne?.weight)).toBe(2);
    expect(Number(snapshotItemOne?.score)).toBe(80);
    expect(
      await prisma.auditLog.count({
        where: {
          actorId: leadExternalAgent.id,
          action: 'report.published',
          entityId: queueHigh.reportId,
        },
      }),
    ).toBe(1);

    const publicOne = await request(app.getHttpServer())
      .get(`/directory/institutions/institusi-audit-satu-${runId}`)
      .expect(200);
    expect(publicOne.body.latestScore).toMatchObject({
      totalScore: 75,
      templateVersionNumber,
    });
    const zones = publicOne.body.latestScore.zones as Array<{
      zoneName: string;
      score: number;
    }>;
    expect(zones[0].score).toBe(73.33);
    expect(zones[1].score).toBe(76.67);
    const publicReports = publicOne.body.reports as Array<{
      id: string;
      status: string;
      officialReportUrl: string | null;
    }>;
    const publishedPublicReport = publicReports.find(
      (item) => item.id === queueHigh.reportId,
    );
    expect(publishedPublicReport).toMatchObject({
      status: 'published',
      officialReportUrl: `/laporan/${queueHigh.reportId}`,
    });
    expect(JSON.stringify(publicOne.body)).not.toContain(reporterFullName);
    expect(JSON.stringify(publicOne.body)).not.toContain('@edutrax.test');

    const official = await request(app.getHttpServer())
      .get(`/reports/published/${queueHigh.reportId}`)
      .expect(200);
    expect(official.body.report).toMatchObject({
      id: queueHigh.reportId,
      status: 'published',
      score: {
        totalScore: 75,
        templateVersionNumber: expect.any(Number),
      },
    });
    expect(official.body.report.score.items).toHaveLength(4);
    expect(JSON.stringify(official.body)).not.toContain(reporterFullName);
    await request(app.getHttpServer())
      .get(`/reports/published/${queueOld.reportId}`)
      .expect(404);

    const ownPublished = await reporterAgent
      .get(`/me/reports/${queueHigh.reportId}`)
      .expect(200);
    expect(ownPublished.body.report).toMatchObject({
      status: 'published',
      officialReportUrl: `/laporan/${queueHigh.reportId}`,
    });
    expect(ownPublished.body.report.timeline).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ fromStatus: 'in_audit', toStatus: 'published' }),
      ]),
    );
    const ownText = JSON.stringify(ownPublished.body);
    expect(ownText).not.toContain(leadExternalAgent.fullName);
    expect(ownText).not.toContain(monitorIndependentAgent.fullName);

    const csv = await leadExternalAgent
      .get(`/audits/${noMonitorAuditId}/export?format=csv`)
      .expect(200);
    expect(csv.headers['content-type']).toContain('text/csv');
    const csvText = csv.text as string;
    expect(csvText).toContain(`Institusi Audit Satu ${runId}`);
    expect(csvText).toContain('75.00');
    expect(csvText).toContain('WITA');
    expect(csvText).toContain('tanggal_audit');
    expect(csvText).toContain(noMonitorAuditDateLabel);
    expect(csvText).toContain('Jalur sempit');
    expect(csvText).toContain('Ramp rusak');
    expect(csvText).not.toContain('WIB');
    expect(csvText).toContain(leadExternalAgent.fullName);
    expect(csvText).not.toContain(reporterFullName);
    expect(csvText).not.toContain('@edutrax.test');

    const pdf = await leadExternalAgent
      .get(`/audits/${noMonitorAuditId}/export?format=pdf`)
      .expect(200);
    expect(pdf.headers['content-type']).toContain('application/pdf');
    const pdfText = (pdf.body as Buffer).toString('latin1');
    expect(pdfText.startsWith('%PDF-1.4')).toBe(true);
    expect(pdfText).toContain(`Institusi Audit Satu ${runId}`);
    expect(pdfText).toContain('75.00');
    expect(pdfText).toContain('WITA');
    expect(pdfText).toContain('Tanggal audit:');
    expect(pdfText).toContain(noMonitorAuditDateLabel);
    expect(pdfText).not.toContain('WIB');
    expect(pdfText).not.toContain(reporterFullName);

    const adminCsv = await adminAgent
      .get(`/audits/${noMonitorAuditId}/export?format=csv`)
      .expect(200);
    expect(adminCsv.status).toBe(200);
    expect(
      await prisma.exportLog.count({ where: { auditId: noMonitorAuditId } }),
    ).toBe(3);
    expect(
      await prisma.auditLog.count({
        where: {
          entityId: noMonitorAuditId,
          action: 'report.exported',
        },
      }),
    ).toBe(3);

    const forbiddenExport = await auditorOtherAgent
      .get(`/audits/${noMonitorAuditId}/export?format=pdf`)
      .expect(403);
    expect(forbiddenExport.body.code).toBe('EXPORT_FORBIDDEN');
    await voterAgent.get(`/audits/${noMonitorAuditId}/export?format=pdf`).expect(403);
    await request(app.getHttpServer())
      .get(`/audits/${noMonitorAuditId}/export?format=pdf`)
      .expect(401);

    const activeIndicators = await prisma.indicator.findMany({
      where: { isActive: true, zone: { isActive: true } },
      select: { id: true },
    });
    const testedIndicatorIds = new Set([
      indicatorOneId,
      indicatorTwoId,
      indicatorThreeId,
      indicatorFourId,
    ]);
    const masterDraft = await adminAgent
      .put('/admin/master-audit/draft')
      .send({
        notes: 'Bobot berubah setelah publikasi',
        items: [
          { indicatorId: indicatorOneId, weight: 5, stage: 1 },
          { indicatorId: indicatorTwoId, weight: 1, stage: 2 },
          { indicatorId: indicatorThreeId, weight: 1, stage: 3 },
          { indicatorId: indicatorFourId, weight: 2, stage: 4 },
          ...activeIndicators
            .filter((indicator) => !testedIndicatorIds.has(indicator.id))
            .map((indicator) => ({
              indicatorId: indicator.id,
              weight: 1,
              stage: 1,
            })),
        ],
      })
      .expect(200);
    const newDraftId: string = masterDraft.body.draftVersion.id;
    createdVersionIds.push(newDraftId);
    const newVersion = await adminAgent
      .post('/admin/master-audit/draft/publish')
      .expect(201);
    createdVersionIds.push(newVersion.body.templateVersion.id);

    const immutableSnapshot = await prisma.scoreSnapshot.findUniqueOrThrow({
      where: { auditId: noMonitorAuditId },
      include: { items: true },
    });
    expect(Number(immutableSnapshot.totalScore)).toBe(75);
    expect(immutableSnapshot.templateVersionId).toBe(templateVersionId);
    expect(
      Number(
        immutableSnapshot.items.find((item) => item.indicatorId === indicatorOneId)
          ?.weight,
      ),
    ).toBe(2);
    const publicAfterWeightChange = await request(app.getHttpServer())
      .get(`/directory/institutions/institusi-audit-satu-${runId}`)
      .expect(200);
    expect(publicAfterWeightChange.body.latestScore.totalScore).toBe(75);
  });

  it('menjalankan audit bermonitor, gate revisi, persetujuan, skor, dan ekspor (MON-01–02, AUD-04, SCR-02)', async () => {
    const beforeMonitored = await request(app.getHttpServer())
      .get(`/directory/institutions/institusi-audit-dua-${runId}`)
      .expect(200);
    expect(beforeMonitored.body.latestScore).toBeNull();

    const monitorTasks = await monitorIndependentAgent
      .get('/auditor/tasks')
      .expect(200);
    expect(
      monitorTasks.body.tasks.find(
        (item: { id: string }) => item.id === monitoredAuditId,
      ),
    ).toMatchObject({
      role: 'monitor',
      reportStatus: 'assigned',
      monitorRequired: true,
    });

    const monitorDetail = await monitorIndependentAgent
      .get(`/auditor/tasks/${monitoredAuditId}`)
      .expect(200);
    expect(monitorDetail.body.task).toMatchObject({
      role: 'monitor',
      monitorRequired: true,
      report: { id: queueOld.reportId, status: 'assigned' },
    });
    const monitorDetailText = JSON.stringify(monitorDetail.body);
    expect(monitorDetailText).not.toContain(reporterFullName);
    expect(monitorDetailText).not.toContain(reporterEmail);

    const monitorMutation = await monitorIndependentAgent
      .put(`/auditor/tasks/${monitoredAuditId}/stages/1`)
      .send(entriesFor(indicatorOneId, 95))
      .expect(403);
    expect(monitorMutation.body.code).toBe('LEAD_ONLY');
    const leadMonitorNote = await leadInternalTwoAgent
      .post(`/auditor/tasks/${monitoredAuditId}/notes`)
      .send({ note: 'Catatan lead tidak diizinkan' })
      .expect(403);
    expect(leadMonitorNote.body.code).toBe('MONITOR_ONLY');

    const emptyNote = await monitorIndependentAgent
      .post(`/auditor/tasks/${monitoredAuditId}/notes`)
      .send({ note: '   ' })
      .expect(400);
    expect(emptyNote.body.code).toBe('VALIDATION_ERROR');
    const noteResponse = await monitorIndependentAgent
      .post(`/auditor/tasks/${monitoredAuditId}/notes`)
      .send({ note: 'Periksa bukti ramp dan foto' })
      .expect(201);
    expect(noteResponse.body.note).toMatchObject({
      note: 'Periksa bukti ramp dan foto',
      author: { id: monitorIndependentId, fullName: monitorIndependentAgent.fullName },
    });
    expect(
      await prisma.auditLog.count({
        where: {
          actorId: monitorIndependentId,
          action: 'monitor.note_added',
          entityId: monitoredAuditId,
        },
      }),
    ).toBe(1);

    const monitorExportBefore = await monitorIndependentAgent
      .get(`/audits/${monitoredAuditId}/export?format=csv`)
      .expect(409);
    expect(monitorExportBefore.body.code).toBe('EXPORT_NOT_AVAILABLE');

    await leadInternalTwoAgent
      .post(`/auditor/tasks/${monitoredAuditId}/review`)
      .send({ action: 'start' })
      .expect(201);
    await leadInternalTwoAgent
      .post(`/auditor/tasks/${monitoredAuditId}/review`)
      .send({ action: 'accept' })
      .expect(201);

    for (const [stage, indicatorId, value, finding] of [
      [1, indicatorOneId, 70, 'Temuan awal'],
      [2, indicatorTwoId, 80, 'Ramp landai'],
      [3, indicatorThreeId, 60, 'Lorong sempit'],
      [4, indicatorFourId, 90, 'Toilet aksesibel'],
    ] as const) {
      const saved = await leadInternalTwoAgent
        .put(`/auditor/tasks/${monitoredAuditId}/stages/${stage}`)
        .send(entriesFor(indicatorId, value, finding))
        .expect(200);
      expect(saved.body.stage.reportStatus).toBe(
        stage === 4 ? 'pending_monitor' : 'in_audit',
      );
    }

    const reportPendingMonitor = await prisma.report.findUniqueOrThrow({
      where: { id: queueOld.reportId },
    });
    expect(reportPendingMonitor.status).toBe('pending_monitor');
    const leadEarlyPublish = await leadInternalTwoAgent
      .post(`/auditor/tasks/${monitoredAuditId}/publish`)
      .expect(409);
    expect(leadEarlyPublish.body.code).toBe('MONITOR_APPROVAL_REQUIRED');
    expect(
      await prisma.scoreSnapshot.count({ where: { auditId: monitoredAuditId } }),
    ).toBe(0);

    const publicBeforeApprove = await request(app.getHttpServer())
      .get(`/directory/institutions/institusi-audit-dua-${runId}`)
      .expect(200);
    expect(publicBeforeApprove.body.latestScore).toBeNull();

    const leadApprove = await leadInternalTwoAgent
      .post(`/auditor/tasks/${monitoredAuditId}/monitor-decision`)
      .send({ decision: 'approve' })
      .expect(403);
    expect(leadApprove.body.code).toBe('MONITOR_ONLY');

    const rejectWithoutReason = await monitorIndependentAgent
      .post(`/auditor/tasks/${monitoredAuditId}/monitor-decision`)
      .send({ decision: 'reject' })
      .expect(400);
    expect(rejectWithoutReason.body.code).toBe('VALIDATION_ERROR');
    expect(rejectWithoutReason.body.fieldErrors.reason).toBeDefined();

    const rejectionReason = 'Temuan Tahap 1 perlu diperbarui';
    const rejected = await monitorIndependentAgent
      .post(`/auditor/tasks/${monitoredAuditId}/monitor-decision`)
      .send({
        decision: 'reject',
        reason: rejectionReason,
      })
      .expect(201);
    expect(rejected.body).toEqual({
      status: 'revision_required',
      revisionCount: 1,
    });
    const storedRevision = await prisma.audit.findUniqueOrThrow({
      where: { id: monitoredAuditId },
      select: {
        revisionCount: true,
        monitorApprovedAt: true,
        completedAt: true,
      },
    });
    expect(storedRevision).toMatchObject({
      revisionCount: 1,
      monitorApprovedAt: null,
      completedAt: null,
    });
    expect(
      await prisma.reportStatusHistory.count({
        where: {
          reportId: queueOld.reportId,
          fromStatus: 'pending_monitor',
          toStatus: 'revision_required',
        },
      }),
    ).toBe(1);

    const leadRevisionTask = await leadInternalTwoAgent
      .get(`/auditor/tasks/${monitoredAuditId}`)
      .expect(200);
    expect(leadRevisionTask.body.task.revisionReasons).toHaveLength(1);
    expect(leadRevisionTask.body.task.revisionReasons[0]).toMatchObject({
      reason: rejectionReason,
    });
    expect(
      Number.isNaN(
        Date.parse(leadRevisionTask.body.task.revisionReasons[0].createdAt),
      ),
    ).toBe(false);
    const monitorRevisionTask = await monitorIndependentAgent
      .get(`/auditor/tasks/${monitoredAuditId}`)
      .expect(200);
    expect(monitorRevisionTask.body.task.revisionReasons).toHaveLength(1);
    expect(monitorRevisionTask.body.task.revisionReasons[0].reason).toBe(
      rejectionReason,
    );

    const reporterRevisionDetail = await reporterAgent
      .get(`/me/reports/${queueOld.reportId}`)
      .expect(200);
    expect(
      reporterRevisionDetail.body.report.timeline.find(
        (entry: { toStatus: string }) =>
          entry.toStatus === 'revision_required',
      ),
    ).toMatchObject({ toStatus: 'revision_required', reason: null });
    expect(JSON.stringify(reporterRevisionDetail.body)).not.toContain(
      rejectionReason,
    );

    const revisedStage = await leadInternalTwoAgent
      .put(`/auditor/tasks/${monitoredAuditId}/stages/1`)
      .send(entriesFor(indicatorOneId, 100, 'Temuan diperbarui setelah revisi'))
      .expect(200);
    expect(revisedStage.body.stage.reportStatus).toBe('revision_required');
    const stillNoSnapshot = await prisma.scoreSnapshot.count({
      where: { auditId: monitoredAuditId },
    });
    expect(stillNoSnapshot).toBe(0);

    const resubmitted = await leadInternalTwoAgent
      .post(`/auditor/tasks/${monitoredAuditId}/resubmit`)
      .expect(201);
    expect(resubmitted.body.status).toBe('pending_monitor');
    const storedResubmitted = await prisma.report.findUniqueOrThrow({
      where: { id: queueOld.reportId },
    });
    expect(storedResubmitted.status).toBe('pending_monitor');

    const secondRejectionReason = 'Tahap 2 perlu bukti tambahan';
    const secondRejected = await monitorIndependentAgent
      .post(`/auditor/tasks/${monitoredAuditId}/monitor-decision`)
      .send({
        decision: 'reject',
        reason: secondRejectionReason,
      })
      .expect(201);
    expect(secondRejected.body).toEqual({
      status: 'revision_required',
      revisionCount: 2,
    });
    expect(
      await prisma.auditLog.count({
        where: {
          actorId: monitorIndependentId,
          action: 'monitor.rejected',
          entityId: monitoredAuditId,
        },
      }),
    ).toBe(2);

    const twoRevisionReasons = await leadInternalTwoAgent
      .get(`/auditor/tasks/${monitoredAuditId}`)
      .expect(200);
    const revisionReasons = twoRevisionReasons.body.task.revisionReasons as Array<{
      reason: string;
      createdAt: string;
    }>;
    expect(revisionReasons).toHaveLength(2);
    expect(revisionReasons[0].reason).toBe(secondRejectionReason);
    expect(revisionReasons[1].reason).toBe(rejectionReason);
    expect(
      revisionReasons.every(
        (revision) => !Number.isNaN(Date.parse(revision.createdAt)),
      ),
    ).toBe(true);
    const monitorTwoReasons = await monitorIndependentAgent
      .get(`/auditor/tasks/${monitoredAuditId}`)
      .expect(200);
    expect(monitorTwoReasons.body.task.revisionReasons).toHaveLength(2);
    const reporterAfterSecond = await reporterAgent
      .get(`/me/reports/${queueOld.reportId}`)
      .expect(200);
    expect(JSON.stringify(reporterAfterSecond.body)).not.toContain(
      secondRejectionReason,
    );
    for (const timelineEntry of reporterAfterSecond.body.report.timeline as Array<{
      toStatus: string;
      reason: string | null;
    }>) {
      if (timelineEntry.toStatus !== 'rejected' && timelineEntry.toStatus !== 'archived') {
        expect(timelineEntry.reason).toBeNull();
      }
    }

    const secondResubmitted = await leadInternalTwoAgent
      .post(`/auditor/tasks/${monitoredAuditId}/resubmit`)
      .expect(201);
    expect(secondResubmitted.body.status).toBe('pending_monitor');

    const approved = await monitorIndependentAgent
      .post(`/auditor/tasks/${monitoredAuditId}/monitor-decision`)
      .send({ decision: 'approve' })
      .expect(201);
    expect(approved.body.status).toBe('published');
    expect(approved.body.scoreSnapshot).toMatchObject({ totalScore: 86.67 });

    const storedApprovedAudit = await prisma.audit.findUniqueOrThrow({
      where: { id: monitoredAuditId },
      select: {
        monitorApprovedAt: true,
        revisionCount: true,
        completedAt: true,
      },
    });
    expect(storedApprovedAudit.monitorApprovedAt).not.toBeNull();
    expect(storedApprovedAudit.revisionCount).toBe(2);
    expect(storedApprovedAudit.completedAt).not.toBeNull();
    expect(
      await prisma.auditLog.count({
        where: {
          actorId: monitorIndependentId,
          action: 'monitor.approved',
          entityId: monitoredAuditId,
        },
      }),
    ).toBe(1);
    expect(
      await prisma.auditLog.count({
        where: {
          actorId: monitorIndependentId,
          action: 'report.published',
          entityId: queueOld.reportId,
        },
      }),
    ).toBe(1);

    const secondDecision = await monitorIndependentAgent
      .post(`/auditor/tasks/${monitoredAuditId}/monitor-decision`)
      .send({ decision: 'approve' })
      .expect(409);
    expect(secondDecision.body.code).toBe('REPORT_NOT_PENDING_MONITOR');
    expect(
      await prisma.scoreSnapshot.count({ where: { auditId: monitoredAuditId } }),
    ).toBe(1);

    const publicAfterApprove = await request(app.getHttpServer())
      .get(`/directory/institutions/institusi-audit-dua-${runId}`)
      .expect(200);
    expect(publicAfterApprove.body.latestScore.totalScore).toBe(86.67);
    const officialAfterMonitor = await request(app.getHttpServer())
      .get(`/reports/published/${queueOld.reportId}`)
      .expect(200);
    expect(JSON.stringify(officialAfterMonitor.body)).not.toContain(
      rejectionReason,
    );
    expect(JSON.stringify(officialAfterMonitor.body)).not.toContain(
      secondRejectionReason,
    );
    expect(JSON.stringify(publicAfterApprove.body)).not.toContain(
      rejectionReason,
    );

    const monitoredStageResults = await prisma.auditStageResult.findMany({
      where: { auditId: monitoredAuditId, completedAt: { not: null } },
      select: { completedAt: true },
    });
    const latestMonitoredStageTime = new Date(
      Math.max(
        ...monitoredStageResults.map((result) =>
          (result.completedAt as Date).getTime(),
        ),
      ),
    );
    const publishedMonitorTask = await monitorIndependentAgent
      .get(`/auditor/tasks/${monitoredAuditId}`)
      .expect(200);
    expect(publishedMonitorTask.body.task.completedAt).toBe(
      latestMonitoredStageTime.toISOString(),
    );
    const monitoredAuditDateLabel = `${new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'long',
      timeStyle: 'short',
      timeZone: 'Asia/Makassar',
    }).format(latestMonitoredStageTime)} WITA`;
    const monitorCsv = await monitorIndependentAgent
      .get(`/audits/${monitoredAuditId}/export?format=csv`)
      .expect(200);
    const monitorCsvText = monitorCsv.text as string;
    expect(monitorCsvText).toContain(`Institusi Audit Dua ${runId}`);
    expect(monitorCsvText).toContain('86.67');
    expect(monitorCsvText).toContain('WITA');
    expect(monitorCsvText).toContain('tanggal_audit');
    expect(monitorCsvText).toContain(monitoredAuditDateLabel);
    expect(monitorCsvText).toContain('Temuan diperbarui setelah revisi');
    expect(monitorCsvText).not.toContain('WIB');
    expect(monitorCsvText).not.toContain(reporterFullName);

    const leadPdf = await leadInternalTwoAgent
      .get(`/audits/${monitoredAuditId}/export?format=pdf`)
      .expect(200);
    expect(leadPdf.headers['content-type']).toContain('application/pdf');
    const leadPdfText = (leadPdf.body as Buffer).toString('latin1');
    expect(leadPdfText).toContain('86.67');
    expect(leadPdfText).toContain('Tanggal audit:');
    expect(leadPdfText).toContain(monitoredAuditDateLabel);
    expect(leadPdfText).toContain('Tanggal publikasi:');

    await leadExternalAgent
      .get(`/audits/${monitoredAuditId}/export?format=csv`)
      .expect(403);
    expect(
      await prisma.exportLog.count({ where: { auditId: monitoredAuditId } }),
    ).toBe(2);
  });

  it('mencabut akses auditor setelah laporan diarsipkan (AC-MOD-02, AC-AUD-01)', async () => {
    const archiveReason = `Laporan duplikat arsip ${runId}`;
    await adminAgent
      .post(`/admin/moderation/reports/${queueRace.reportId}/archive`)
      .send({ reason: archiveReason })
      .expect(201);

    const tasksAfterArchive = await leadExternalAgent
      .get('/auditor/tasks')
      .expect(200);
    expect(
      tasksAfterArchive.body.tasks.some(
        (task: { id: string }) => task.id === raceAuditId,
      ),
    ).toBe(false);

    const taskAfterArchive = await leadExternalAgent
      .get(`/auditor/tasks/${raceAuditId}`)
      .expect(403);
    expect(taskAfterArchive.body.code).toBe('REPORT_ARCHIVED');
    const archivedMedia = await leadExternalAgent
      .get(`/auditor/tasks/${raceAuditId}/media/${queueRace.mediaId}`)
      .expect(403);
    expect(archivedMedia.body.code).toBe('REPORT_ARCHIVED');
  });
});
