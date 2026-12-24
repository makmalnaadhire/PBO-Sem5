import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.util.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const ELIGIBLE_STATUSES = [
  'submitted',
  'assigned',
  'in_review',
  'in_audit',
  'pending_monitor',
  'revision_required',
] as const;

const FIXTURE_STATUSES = [
  ...ELIGIBLE_STATUSES,
  'published',
  'rejected',
  'archived',
] as const;

interface ModerationReportBody {
  id: string;
  description: string;
  locationDetail: string;
  status: string;
  upvoteCount: number;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
  institution: { id: string; name: string };
  reporter: { id: string; fullName: string; email: string };
}

describe('Report moderation (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminAgent: request.Agent;
  let userAgent: request.Agent;
  let auditorAgent: request.Agent;
  let pendingAuditorAgent: request.Agent;
  let adminId: string;
  let userAgentId: string;
  let institutionId: string;
  const runId = randomUUID();
  const createdUserIds: string[] = [];
  const createdReportIds: string[] = [];
  const reportByStatus = new Map<string, ModerationReportBody>();

  const uniqueEmail = (prefix: string) =>
    `e2e-mod-${prefix}-${randomUUID()}@edutrax.test`;

  async function loginUser(
    email: string,
    password: string,
  ): Promise<request.Agent> {
    const agent = request.agent(app.getHttpServer());
    await agent.post('/auth/login').send({ email, password }).expect(200);
    return agent;
  }

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);

    const adminEmail = uniqueEmail('admin');
    const adminPassword = 'AdminMod123!';
    const admin = await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: await hashPassword(adminPassword),
        fullName: 'Admin Moderasi E2E',
        role: 'admin',
        status: 'active',
      },
    });
    adminId = admin.id;
    createdUserIds.push(admin.id);

    const reporterEmail = uniqueEmail('reporter');
    const reporterPassword = 'ReporterMod123!';
    const reporter = await prisma.user.create({
      data: {
        email: reporterEmail,
        passwordHash: await hashPassword(reporterPassword),
        fullName: 'Pelapor Moderasi E2E',
        role: 'user',
        status: 'active',
      },
    });
    userAgentId = reporter.id;
    createdUserIds.push(reporter.id);

    const auditorEmail = uniqueEmail('auditor');
    const auditorPassword = 'AuditorMod123!';
    const auditor = await prisma.user.create({
      data: {
        email: auditorEmail,
        passwordHash: await hashPassword(auditorPassword),
        fullName: 'Auditor Moderasi E2E',
        role: 'auditor',
        status: 'active',
      },
    });
    createdUserIds.push(auditor.id);
    await prisma.auditorProfile.create({
      data: {
        userId: auditor.id,
        verifiedBy: admin.id,
        verifiedAt: new Date(),
      },
    });

    const pendingEmail = uniqueEmail('pending');
    const pendingPassword = 'PendingMod123!';
    const pending = await prisma.user.create({
      data: {
        email: pendingEmail,
        passwordHash: await hashPassword(pendingPassword),
        fullName: 'Auditor Pending Moderasi E2E',
        role: 'auditor',
        status: 'pending',
      },
    });
    createdUserIds.push(pending.id);
    await prisma.auditorProfile.create({ data: { userId: pending.id } });

    const institution = await prisma.institution.create({
      data: {
        name: `Institusi Moderasi ${runId}`,
        slug: `institusi-moderasi-${runId}`,
        address: 'Jl. Pengujian Moderasi No. 1',
        city: 'Balikpapan',
        description: 'Institusi untuk pengujian moderasi laporan.',
      },
    });
    institutionId = institution.id;

    for (const status of FIXTURE_STATUSES) {
      const report = await prisma.report.create({
        data: {
          institutionId: institution.id,
          reporterId: reporter.id,
          description: `Laporan moderasi ${status} ${runId}`,
          locationDetail: `Lokasi ${status} ${runId}`,
          status,
          upvoteCount: status === 'submitted' ? 3 : status === 'published' ? 5 : 0,
          rejectionReason:
            status === 'rejected' ? 'Tidak valid saat tinjau bukti.' : null,
          archivedAt: status === 'archived' ? new Date() : null,
        },
        include: {
          institution: { select: { id: true, name: true } },
          reporter: { select: { id: true, fullName: true, email: true } },
        },
      });
      createdReportIds.push(report.id);
      reportByStatus.set(status, {
        id: report.id,
        description: report.description,
        locationDetail: report.locationDetail,
        status: report.status,
        upvoteCount: report.upvoteCount,
        rejectionReason: report.rejectionReason,
        createdAt: report.createdAt.toISOString(),
        updatedAt: report.updatedAt.toISOString(),
        archivedAt: report.archivedAt?.toISOString() ?? null,
        institution: report.institution,
        reporter: report.reporter,
      });
    }

    adminAgent = await loginUser(adminEmail, adminPassword);
    userAgent = await loginUser(reporterEmail, reporterPassword);
    auditorAgent = await loginUser(auditorEmail, auditorPassword);
    pendingAuditorAgent = await loginUser(pendingEmail, pendingPassword);
  });

  afterAll(async () => {
    if (!prisma) {
      await app?.close();
      return;
    }

    await prisma.auditLog.deleteMany({
      where: {
        OR: [
          { actorId: { in: createdUserIds } },
          { entityId: { in: createdReportIds } },
        ],
      },
    });
    await prisma.session.deleteMany({
      where: { userId: { in: createdUserIds } },
    });
    await prisma.auditorProfile.deleteMany({
      where: { userId: { in: createdUserIds } },
    });
    await prisma.moderationAction.deleteMany({
      where: {
        OR: [
          { reportId: { in: createdReportIds } },
          { adminId: { in: createdUserIds } },
        ],
      },
    });
    await prisma.reportStatusHistory.deleteMany({
      where: {
        OR: [
          { reportId: { in: createdReportIds } },
          { changedBy: { in: createdUserIds } },
        ],
      },
    });
    await prisma.report.deleteMany({
      where: { id: { in: createdReportIds } },
    });
    await prisma.institution.deleteMany({
      where: { id: institutionId },
    });
    await prisma.user.deleteMany({
      where: { id: { in: createdUserIds } },
    });
    await app.close();
  });

  it('membatasi daftar dan arsip moderasi hanya untuk admin (AC-MOD-03)', async () => {
    await request(app.getHttpServer())
      .get('/admin/moderation/reports')
      .expect(401);
    await request(app.getHttpServer())
      .post(
        `/admin/moderation/reports/${reportByStatus.get('submitted')?.id}/archive`,
      )
      .send({ reason: 'Tanpa sesi' })
      .expect(401);

    const fakeId = '00000000-0000-4000-8000-000000000000';
    for (const agent of [userAgent, auditorAgent, pendingAuditorAgent]) {
      const list = await agent.get('/admin/moderation/reports').expect(403);
      expect(list.body.code).toBe('FORBIDDEN_ROLE');

      const archive = await agent
        .post(`/admin/moderation/reports/${fakeId}/archive`)
        .send({ reason: 'Bukan admin' })
        .expect(403);
      expect(archive.body.code).toBe('FORBIDDEN_ROLE');
    }

    const adminList = await adminAgent
      .get('/admin/moderation/reports')
      .expect(200);
    expect(Array.isArray(adminList.body.reports)).toBe(true);
  });

  it('menyaring laporan non-arsip, mencari, dan tidak menampilkan laporan archived (AC-MOD-02)', async () => {
    const all = await adminAgent
      .get(`/admin/moderation/reports?q=${runId}`)
      .expect(200);
    const statuses = all.body.reports.map(
      (report: ModerationReportBody) => report.status,
    );
    for (const status of FIXTURE_STATUSES) {
      if (status === 'archived') {
        expect(statuses).not.toContain(status);
      } else {
        expect(statuses).toContain(status);
      }
    }
    expect(all.body.reports).toHaveLength(FIXTURE_STATUSES.length - 1);
    expect(
      all.body.reports.find(
        (report: ModerationReportBody) => report.status === 'submitted',
      ),
    ).toMatchObject({
      description: `Laporan moderasi submitted ${runId}`,
      locationDetail: `Lokasi submitted ${runId}`,
      upvoteCount: 3,
      institution: { id: institutionId },
      reporter: { id: userAgentId },
    });

    const publishedOnly = await adminAgent
      .get(`/admin/moderation/reports?status=published&q=${runId}`)
      .expect(200);
    expect(publishedOnly.body.reports).toHaveLength(1);
    expect(publishedOnly.body.reports[0].status).toBe('published');

    const archivedFilter = await adminAgent
      .get(`/admin/moderation/reports?status=archived&q=${runId}`)
      .expect(400);
    expect(archivedFilter.body.code).toBe('VALIDATION_ERROR');
    expect(archivedFilter.body.fieldErrors.status).toBeDefined();

    const noMatch = await adminAgent
      .get(`/admin/moderation/reports?q=tidak-ada-${runId}`)
      .expect(200);
    expect(noMatch.body.reports).toHaveLength(0);
  });

  it('menolak alasan kosong, laporan published/rejected, dan laporan archived (AC-MOD-01, AC-MOD-03)', async () => {
    const submitted = reportByStatus.get('submitted');
    const published = reportByStatus.get('published');
    const rejected = reportByStatus.get('rejected');
    const archived = reportByStatus.get('archived');
    expect(submitted).toBeDefined();
    expect(published).toBeDefined();
    expect(rejected).toBeDefined();
    expect(archived).toBeDefined();
    if (!submitted || !published || !rejected || !archived) {
      return;
    }

    for (const body of [{}, { reason: '' }, { reason: '   ' }]) {
      const invalid = await adminAgent
        .post(`/admin/moderation/reports/${submitted.id}/archive`)
        .send(body)
        .expect(400);
      expect(invalid.body.code).toBe('VALIDATION_ERROR');
      expect(invalid.body.fieldErrors.reason).toBeDefined();
    }

    const tooLong = await adminAgent
      .post(`/admin/moderation/reports/${submitted.id}/archive`)
      .send({ reason: 'x'.repeat(1001) })
      .expect(400);
    expect(tooLong.body.fieldErrors.reason).toBeDefined();

    const stillSubmitted = await prisma.report.findUniqueOrThrow({
      where: { id: submitted.id },
    });
    expect(stillSubmitted.status).toBe('submitted');
    expect(stillSubmitted.archivedAt).toBeNull();

    const missing = await adminAgent
      .post(
        '/admin/moderation/reports/00000000-0000-4000-8000-000000000000/archive',
      )
      .send({ reason: 'Laporan tidak ada' })
      .expect(404);
    expect(missing.body.code).toBe('REPORT_NOT_FOUND');

    const publishedResult = await adminAgent
      .post(`/admin/moderation/reports/${published.id}/archive`)
      .send({ reason: 'Coba arsip laporan terbit' })
      .expect(409);
    expect(publishedResult.body.code).toBe('REPORT_NOT_MODERATABLE');

    const rejectedResult = await adminAgent
      .post(`/admin/moderation/reports/${rejected.id}/archive`)
      .send({ reason: 'Coba arsip laporan ditolak' })
      .expect(409);
    expect(rejectedResult.body.code).toBe('REPORT_NOT_MODERATABLE');

    const archivedResult = await adminAgent
      .post(`/admin/moderation/reports/${archived.id}/archive`)
      .send({ reason: 'Coba arsip ulang' })
      .expect(409);
    expect(archivedResult.body.code).toBe('REPORT_NOT_MODERATABLE');

    const untouched = await prisma.report.findUniqueOrThrow({
      where: { id: published.id },
    });
    expect(untouched.status).toBe('published');
    expect(untouched.archivedAt).toBeNull();
    expect(
      await prisma.moderationAction.count({
        where: {
          reportId: { in: [published.id, rejected.id, archived.id] },
        },
      }),
    ).toBe(0);
  });

  it('mengarsipkan semua status pra-published secara atomik dengan riwayat dan audit log (AC-MOD-01, AC-MOD-04)', async () => {
    for (const status of ELIGIBLE_STATUSES) {
      const fixture = reportByStatus.get(status);
      expect(fixture).toBeDefined();
      if (!fixture) {
        continue;
      }
      const reason = `  Spam atau duplikat ${status} ${runId}  `;

      const response = await adminAgent
        .post(`/admin/moderation/reports/${fixture.id}/archive`)
        .send({ reason })
        .expect(201);

      expect(response.body.report).toMatchObject({
        id: fixture.id,
        status: 'archived',
        institution: { id: institutionId },
        reporter: { id: userAgentId },
      });
      expect(response.body.report.archivedAt).toBeTruthy();
      expect(response.body.moderationAction).toMatchObject({
        action: 'archive',
        previousStatus: status,
        reason: `Spam atau duplikat ${status} ${runId}`,
      });

      const storedReport = await prisma.report.findUniqueOrThrow({
        where: { id: fixture.id },
      });
      expect(storedReport.status).toBe('archived');
      expect(storedReport.archivedAt).not.toBeNull();

      const action = await prisma.moderationAction.findFirstOrThrow({
        where: {
          reportId: fixture.id,
          adminId,
          action: 'archive',
        },
      });
      expect(action.previousStatus).toBe(status);
      expect(action.reason).toBe(`Spam atau duplikat ${status} ${runId}`);

      const history = await prisma.reportStatusHistory.findFirstOrThrow({
        where: {
          reportId: fixture.id,
          toStatus: 'archived',
        },
      });
      expect(history.fromStatus).toBe(status);
      expect(history.changedBy).toBe(adminId);
      expect(history.reason).toBe(`Spam atau duplikat ${status} ${runId}`);

      const audit = await prisma.auditLog.findFirstOrThrow({
        where: {
          actorId: adminId,
          action: 'report.archived',
          entityType: 'report',
          entityId: fixture.id,
        },
      });
      expect(audit.metadata).toMatchObject({
        previousStatus: status,
        reason: `Spam atau duplikat ${status} ${runId}`,
        institutionId,
      });

      const secondAttempt = await adminAgent
        .post(`/admin/moderation/reports/${fixture.id}/archive`)
        .send({ reason: 'Arsip ulang' })
        .expect(409);
      expect(secondAttempt.body.code).toBe('REPORT_NOT_MODERATABLE');
      expect(
        await prisma.moderationAction.count({
          where: { reportId: fixture.id },
        }),
      ).toBe(1);
    }

    const remaining = await adminAgent
      .get(`/admin/moderation/reports?q=${runId}`)
      .expect(200);
    const remainingStatuses = remaining.body.reports.map(
      (report: ModerationReportBody) => report.status,
    );
    expect(remainingStatuses.sort()).toEqual(['published', 'rejected']);

    expect(
      await prisma.moderationAction.count({
        where: { reportId: { in: createdReportIds } },
      }),
    ).toBe(ELIGIBLE_STATUSES.length);
    expect(
      await prisma.reportStatusHistory.count({
        where: {
          reportId: { in: createdReportIds },
          toStatus: 'archived',
          changedBy: adminId,
        },
      }),
    ).toBe(ELIGIBLE_STATUSES.length);
    expect(
      await prisma.auditLog.count({
        where: {
          actorId: adminId,
          action: 'report.archived',
          entityId: { in: createdReportIds },
        },
      }),
    ).toBe(ELIGIBLE_STATUSES.length);
  });
});
