import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.util.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { ReportMediaStorageService } from '../src/reports/report-media-storage.service.js';

const PNG_BUFFER = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from('edutrax-report-evidence'),
]);

describe('Community reports, upvote, bookmark, and public directory (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let mediaStorage: ReportMediaStorageService;
  let adminAgent: request.Agent;
  let reporterAgent: request.Agent;
  let otherAgent: request.Agent;
  let auditorAgent: request.Agent;
  let adminId: string;
  let reporterId: string;
  let otherId: string;
  let activeInstitutionId: string;
  let inactiveInstitutionId: string;
  const runId = randomUUID();
  const createdUserIds: string[] = [];
  const createdInstitutionIds: string[] = [];
  const createdReportIds: string[] = [];
  const createdCredentialKeys: string[] = [];

  const uniqueEmail = (prefix: string) =>
    `e2e-community-${prefix}-${randomUUID()}@edutrax.test`;

  async function login(email: string, password: string): Promise<request.Agent> {
    const agent = request.agent(app.getHttpServer());
    await agent.post('/auth/login').send({ email, password }).expect(200);
    return agent;
  }

  function reportRequest(
    agent: request.Agent,
    fields: {
      institutionId?: string;
      description?: string;
      locationDetail?: string;
    },
    files: Array<{ buffer: Buffer; name: string; contentType: string }>,
  ) {
    let req = agent.post('/reports');
    if (fields.institutionId !== undefined) {
      req = req.field('institutionId', fields.institutionId);
    }
    if (fields.description !== undefined) {
      req = req.field('description', fields.description);
    }
    if (fields.locationDetail !== undefined) {
      req = req.field('locationDetail', fields.locationDetail);
    }
    for (const file of files) {
      req = req.attach('photos', file.buffer, {
        filename: file.name,
        contentType: file.contentType,
      });
    }
    return req;
  }

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
    mediaStorage = app.get(ReportMediaStorageService);

    const adminEmail = uniqueEmail('admin');
    const adminPassword = 'AdminCommunity123!';
    const admin = await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: await hashPassword(adminPassword),
        fullName: 'Admin Community E2E',
        role: 'admin',
        status: 'active',
      },
    });
    adminId = admin.id;
    createdUserIds.push(admin.id);

    const reporterEmail = uniqueEmail('reporter');
    const reporterPassword = 'ReporterCommunity123!';
    const reporter = await prisma.user.create({
      data: {
        email: reporterEmail,
        passwordHash: await hashPassword(reporterPassword),
        fullName: 'Pelapor Community E2E',
        role: 'user',
        status: 'active',
      },
    });
    reporterId = reporter.id;
    createdUserIds.push(reporter.id);

    const otherEmail = uniqueEmail('other');
    const otherPassword = 'OtherCommunity123!';
    const other = await prisma.user.create({
      data: {
        email: otherEmail,
        passwordHash: await hashPassword(otherPassword),
        fullName: 'Pengguna Lain Community E2E',
        role: 'user',
        status: 'active',
      },
    });
    otherId = other.id;
    createdUserIds.push(other.id);

    const auditorEmail = uniqueEmail('auditor');
    const auditorPassword = 'AuditorCommunity123!';
    const auditor = await prisma.user.create({
      data: {
        email: auditorEmail,
        passwordHash: await hashPassword(auditorPassword),
        fullName: 'Auditor Community E2E',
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

    const activeInstitution = await prisma.institution.create({
      data: {
        name: `Institusi Publik ${runId}`,
        slug: `institusi-publik-${runId}`,
        address: `Jl. Alamat Unik ${runId}`,
        city: 'Balikpapan',
        description: 'Institusi aktif untuk pengujian publik dan laporan.',
        isActive: true,
      },
    });
    activeInstitutionId = activeInstitution.id;
    createdInstitutionIds.push(activeInstitution.id);

    const inactiveInstitution = await prisma.institution.create({
      data: {
        name: `Institusi Nonaktif ${runId}`,
        slug: `institusi-nonaktif-${runId}`,
        address: 'Jl. Nonaktif',
        city: 'Balikpapan',
        description: 'Institusi nonaktif untuk pengujian direktori.',
        isActive: false,
      },
    });
    inactiveInstitutionId = inactiveInstitution.id;
    createdInstitutionIds.push(inactiveInstitution.id);

    adminAgent = await login(adminEmail, adminPassword);
    reporterAgent = await login(reporterEmail, reporterPassword);
    otherAgent = await login(otherEmail, otherPassword);
    auditorAgent = await login(auditorEmail, auditorPassword);
  });

  afterAll(async () => {
    if (!prisma) {
      await app?.close();
      return;
    }
    const media = await prisma.reportMedia.findMany({
      where: { reportId: { in: createdReportIds } },
      select: { storageKey: true },
    });
    await mediaStorage
      .removeMany(media.map((item) => item.storageKey))
      .catch(() => undefined);
    await mediaStorage
      .removeMany(createdCredentialKeys)
      .catch(() => undefined);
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
      where: { reportId: { in: createdReportIds } },
    });
    await prisma.reportStatusHistory.deleteMany({
      where: { reportId: { in: createdReportIds } },
    });
    await prisma.reportUpvote.deleteMany({
      where: {
        OR: [
          { userId: { in: createdUserIds } },
          { reportId: { in: createdReportIds } },
        ],
      },
    });
    await prisma.bookmark.deleteMany({
      where: {
        OR: [
          { userId: { in: createdUserIds } },
          { institutionId: { in: createdInstitutionIds } },
        ],
      },
    });
    await prisma.reportMedia.deleteMany({
      where: { reportId: { in: createdReportIds } },
    });
    await prisma.report.deleteMany({
      where: { id: { in: createdReportIds } },
    });
    await prisma.institution.deleteMany({
      where: { id: { in: createdInstitutionIds } },
    });
    await prisma.user.deleteMany({
      where: { id: { in: createdUserIds } },
    });
    await app.close();
  });

  let reportId: string;
  let firstMediaId: string;

  it('menyediakan direktori publik aktif, pencarian, dan detail tanpa login (AC-PUB-01)', async () => {
    const search = await request(app.getHttpServer())
      .get(`/directory/institutions?q=${encodeURIComponent(`Alamat Unik ${runId}`)}`)
      .expect(200);
    expect(search.body.institutions).toHaveLength(1);
    expect(search.body.institutions[0]).toMatchObject({
      id: activeInstitutionId,
      latestScore: null,
    });

    const inactiveSearch = await request(app.getHttpServer())
      .get(`/directory/institutions?q=${runId}`)
      .expect(200);
    expect(
      inactiveSearch.body.institutions.some(
        (item: { id: string }) => item.id === inactiveInstitutionId,
      ),
    ).toBe(false);

    await request(app.getHttpServer())
      .get(`/directory/institutions/institusi-nonaktif-${runId}`)
      .expect(404);

    const detail = await request(app.getHttpServer())
      .get(`/directory/institutions/institusi-publik-${runId}`)
      .expect(200);
    expect(detail.body.institution).toMatchObject({
      id: activeInstitutionId,
      name: `Institusi Publik ${runId}`,
    });
    expect(detail.body.latestScore).toBeNull();
    expect(detail.body.reports).toEqual([]);
    expect(detail.body.viewer).toMatchObject({
      authenticated: false,
      role: null,
      bookmarked: false,
    });
  });

  it('memvalidasi laporan dan upload foto, lalu menyimpan laporan submitted beserta bukti privat (AC-REP-01–04)', async () => {
    const beforeCount = await prisma.report.count({ where: { reporterId } });

    await reportRequest(
      request.agent(app.getHttpServer()) as request.Agent,
      {
        institutionId: activeInstitutionId,
        description: 'Laporan tanpa sesi',
        locationDetail: 'Lokasi tanpa sesi',
      },
      [{ buffer: PNG_BUFFER, name: 'bukti.png', contentType: 'image/png' }],
    ).expect(401);

    await reportRequest(
      adminAgent,
      {
        institutionId: activeInstitutionId,
        description: 'Laporan admin ditolak',
        locationDetail: 'Lokasi admin ditolak',
      },
      [{ buffer: PNG_BUFFER, name: 'bukti.png', contentType: 'image/png' }],
    ).expect(403);

    const noPhoto = await reportRequest(
      reporterAgent,
      {
        institutionId: activeInstitutionId,
        description: 'Laporan tanpa foto uji',
        locationDetail: 'Lokasi tanpa foto',
      },
      [],
    );
    expect(noPhoto.status).toBe(400);
    expect(noPhoto.body.code).toBe('REPORT_MEDIA_REQUIRED');
    expect(noPhoto.body.fieldErrors.photos).toBeDefined();

    const wrongType = await reportRequest(
      reporterAgent,
      {
        institutionId: activeInstitutionId,
        description: 'Laporan tipe salah uji',
        locationDetail: 'Lokasi tipe salah',
      },
      [{ buffer: Buffer.from('bukan gambar'), name: 'salah.txt', contentType: 'text/plain' }],
    );
    expect(wrongType.status).toBe(400);
    expect(wrongType.body.code).toBe('REPORT_MEDIA_TYPE_INVALID');
    expect(JSON.stringify(wrongType.body)).toContain('salah.txt');

    const tooMany = await reportRequest(
      reporterAgent,
      {
        institutionId: activeInstitutionId,
        description: 'Laporan terlalu banyak foto',
        locationDetail: 'Lokasi terlalu banyak foto',
      },
      Array.from({ length: 6 }, (_, index) => ({
        buffer: PNG_BUFFER,
        name: `bukti-${index}.png`,
        contentType: 'image/png',
      })),
    );
    expect([400, 413]).toContain(tooMany.status);
    if (tooMany.status === 400) {
      expect(tooMany.body.code).toBe('REPORT_MEDIA_TOO_MANY');
      expect(JSON.stringify(tooMany.body)).toContain('bukti-5.png');
    }

    const tooLarge = await reportRequest(
      reporterAgent,
      {
        institutionId: activeInstitutionId,
        description: 'Laporan foto terlalu besar',
        locationDetail: 'Lokasi foto terlalu besar',
      },
      [
        {
          buffer: Buffer.concat([
            PNG_BUFFER,
            Buffer.alloc(5 * 1024 * 1024 + 10),
          ]),
          name: 'besar.png',
          contentType: 'image/png',
        },
      ],
    );
    expect([400, 413]).toContain(tooLarge.status);

    expect(await prisma.report.count({ where: { reporterId } })).toBe(beforeCount);

    const description = `Laporan aksesibilitas ${runId}`;
    const locationDetail = `Lorong utama ${runId}`;
    const created = await reportRequest(
      reporterAgent,
      {
        institutionId: activeInstitutionId,
        description,
        locationDetail,
      },
      [
        { buffer: PNG_BUFFER, name: `bukti-${runId}.png`, contentType: 'image/png' },
        { buffer: PNG_BUFFER, name: `kedua-${runId}.png`, contentType: 'image/png' },
      ],
    ).expect(201);

    reportId = created.body.report.id;
    createdReportIds.push(reportId);
    expect(created.body.report).toMatchObject({
      status: 'submitted',
      description,
      locationDetail,
      institution: { id: activeInstitutionId },
    });
    expect(created.body.report.media).toHaveLength(2);
    firstMediaId = created.body.report.media[0].id;

    const storedReport = await prisma.report.findUniqueOrThrow({
      where: { id: reportId },
      include: { media: true, statusHistory: true },
    });
    expect(storedReport.reporterId).toBe(reporterId);
    expect(storedReport.status).toBe('submitted');
    expect(storedReport.media).toHaveLength(2);
    expect(storedReport.statusHistory).toHaveLength(1);
    expect(storedReport.statusHistory[0]).toMatchObject({
      fromStatus: null,
      toStatus: 'submitted',
    });
    const createdAudit = await prisma.auditLog.findFirst({
      where: {
        actorId: reporterId,
        action: 'report.created',
        entityId: reportId,
      },
    });
    expect(createdAudit).not.toBeNull();

    const publicRaw = await request(app.getHttpServer())
      .get(`/directory/institutions/institusi-publik-${runId}`)
      .expect(200);
    const publicReport = publicRaw.body.reports.find(
      (item: { id: string }) => item.id === reportId,
    );
    expect(publicReport).toMatchObject({
      id: reportId,
      status: 'submitted',
      upvoteCount: 0,
      viewerIsReporter: false,
      officialReportUrl: null,
    });
    expect(publicReport).not.toHaveProperty('media');
    expect(publicReport).not.toHaveProperty('reporterId');
    const rawPublicText = JSON.stringify(publicRaw.body);
    expect(rawPublicText).not.toContain('Pelapor Community E2E');
    expect(rawPublicText).not.toContain('@edutrax.test');

    const reporterPublic = await reporterAgent
      .get(`/directory/institutions/institusi-publik-${runId}`)
      .expect(200);
    expect(
      reporterPublic.body.reports.find(
        (item: { id: string }) => item.id === reportId,
      ),
    ).toMatchObject({ viewerIsReporter: true });
    expect(JSON.stringify(reporterPublic.body)).not.toContain(reporterId);
    const otherPublic = await otherAgent
      .get(`/directory/institutions/institusi-publik-${runId}`)
      .expect(200);
    expect(
      otherPublic.body.reports.find(
        (item: { id: string }) => item.id === reportId,
      ),
    ).toMatchObject({ viewerIsReporter: false });

    const ownList = await reporterAgent.get('/me/reports').expect(200);
    expect(ownList.body.reports.some((item: { id: string }) => item.id === reportId)).toBe(true);
    const otherList = await otherAgent.get('/me/reports').expect(200);
    expect(otherList.body.reports.some((item: { id: string }) => item.id === reportId)).toBe(false);

    const ownDetail = await reporterAgent
      .get(`/me/reports/${reportId}`)
      .expect(200);
    expect(ownDetail.body.report).toMatchObject({
      id: reportId,
      status: 'submitted',
      officialReportUrl: null,
      institutionUrl: `/institusi/institusi-publik-${runId}`,
    });
    expect(ownDetail.body.report.media).toHaveLength(2);
    expect(ownDetail.body.report.timeline).toHaveLength(1);
    expect(ownDetail.body.report.timeline[0]).toMatchObject({
      fromStatus: null,
      toStatus: 'submitted',
    });
    expect(ownDetail.body.report.timeline[0]).not.toHaveProperty('changedBy');

    await otherAgent.get(`/me/reports/${reportId}`).expect(404);
    await request(app.getHttpServer()).get(`/me/reports/${reportId}`).expect(401);

    const ownMedia = await reporterAgent
      .get(`/me/reports/${reportId}/media/${firstMediaId}`)
      .expect(200);
    expect(ownMedia.headers['content-type']).toContain('image/png');
    expect(Buffer.compare(ownMedia.body as Buffer, PNG_BUFFER)).toBe(0);
    await otherAgent
      .get(`/me/reports/${reportId}/media/${firstMediaId}`)
      .expect(404);
    await auditorAgent
      .get(`/me/reports/${reportId}/media/${firstMediaId}`)
      .expect(403);
    await request(app.getHttpServer())
      .get(`/me/reports/${reportId}/media/${firstMediaId}`)
      .expect(401);

    const adminMedia = await adminAgent
      .get(`/admin/reports/${reportId}/media/${firstMediaId}`)
      .expect(200);
    expect(adminMedia.headers['content-type']).toContain('image/png');
    expect(
      await prisma.auditLog.count({
        where: {
          actorId: adminId,
          action: 'report.media.viewed',
          entityId: reportId,
        },
      }),
    ).toBe(1);
  });

  it('mengelola upvote toggle, self-upvote, dan penutupan setelah assigned (UPV-01–02, AC-UPV-01–03)', async () => {
    await request(app.getHttpServer())
      .post(`/reports/${reportId}/upvote`)
      .expect(401);
    await adminAgent.post(`/reports/${reportId}/upvote`).expect(403);
    await auditorAgent.post(`/reports/${reportId}/upvote`).expect(403);

    const selfVote = await reporterAgent
      .post(`/reports/${reportId}/upvote`)
      .expect(403);
    expect(selfVote.body.code).toBe('SELF_UPVOTE_FORBIDDEN');
    expect(
      await prisma.report.findUniqueOrThrow({ where: { id: reportId } }),
    ).toMatchObject({ upvoteCount: 0 });

    const voted = await otherAgent
      .post(`/reports/${reportId}/upvote`)
      .expect(200);
    expect(voted.body).toEqual({ voted: true, upvoteCount: 1 });
    expect(
      await prisma.reportUpvote.count({ where: { reportId, userId: otherId } }),
    ).toBe(1);

    const publicWithVote = await otherAgent
      .get(`/directory/institutions/institusi-publik-${runId}`)
      .expect(200);
    expect(publicWithVote.body.viewer).toMatchObject({
      authenticated: true,
      role: 'user',
    });
    expect(
      publicWithVote.body.reports.find(
        (item: { id: string }) => item.id === reportId,
      ),
    ).toMatchObject({
      viewerHasUpvoted: true,
      viewerIsReporter: false,
    });

    const unvoted = await otherAgent
      .post(`/reports/${reportId}/upvote`)
      .expect(200);
    expect(unvoted.body).toEqual({ voted: false, upvoteCount: 0 });
    expect(
      await prisma.reportUpvote.count({ where: { reportId, userId: otherId } }),
    ).toBe(0);

    const revoted = await otherAgent
      .post(`/reports/${reportId}/upvote`)
      .expect(200);
    expect(revoted.body).toEqual({ voted: true, upvoteCount: 1 });

    const assignedFixture = await prisma.report.create({
      data: {
        institutionId: activeInstitutionId,
        reporterId,
        description: `Laporan assigned ${runId}`,
        locationDetail: `Lokasi assigned ${runId}`,
        status: 'assigned',
      },
    });
    createdReportIds.push(assignedFixture.id);
    const closed = await otherAgent
      .post(`/reports/${assignedFixture.id}/upvote`)
      .expect(409);
    expect(closed.body.code).toBe('UPVOTE_CLOSED');
    expect(closed.body.message).toContain('Terkirim');
    expect(closed.body.message).not.toContain('submitted');

    const raceReport = await prisma.report.create({
      data: {
        institutionId: activeInstitutionId,
        reporterId,
        description: `Laporan race upvote ${runId}`,
        locationDetail: `Lokasi race ${runId}`,
        status: 'submitted',
      },
    });
    createdReportIds.push(raceReport.id);
    const raceResponses = await Promise.all([
      otherAgent.post(`/reports/${raceReport.id}/upvote`),
      otherAgent.post(`/reports/${raceReport.id}/upvote`),
    ]);
    for (const response of raceResponses) {
      expect(response.status).toBe(200);
    }
    const raceCount = await prisma.reportUpvote.count({
      where: { reportId: raceReport.id, userId: otherId },
    });
    expect(raceCount).toBeLessThanOrEqual(1);
    const raceStored = await prisma.report.findUniqueOrThrow({
      where: { id: raceReport.id },
      select: { upvoteCount: true },
    });
    expect(raceStored.upvoteCount).toBe(raceCount);
  });

  it('mengelola bookmark privat, institusi nonaktif, dan tampilan publik (BMK-01–02, AC-BMK-01–02)', async () => {
    await request(app.getHttpServer())
      .post(`/institutions/${activeInstitutionId}/bookmark`)
      .expect(401);
    await adminAgent
      .post(`/institutions/${activeInstitutionId}/bookmark`)
      .expect(403);
    await auditorAgent
      .get('/me/bookmarks')
      .expect(403);

    const added = await otherAgent
      .post(`/institutions/${activeInstitutionId}/bookmark`)
      .expect(201);
    expect(added.body).toEqual({ bookmarked: true });

    const otherBookmarks = await otherAgent.get('/me/bookmarks').expect(200);
    expect(otherBookmarks.body.bookmarks).toEqual([
      expect.objectContaining({
        institutionId: activeInstitutionId,
        isAvailable: true,
        institution: expect.objectContaining({
          name: `Institusi Publik ${runId}`,
        }),
      }),
    ]);
    const reporterBookmarks = await reporterAgent
      .get('/me/bookmarks')
      .expect(200);
    expect(reporterBookmarks.body.bookmarks).toEqual([]);

    const detailWithBookmark = await otherAgent
      .get(`/directory/institutions/institusi-publik-${runId}`)
      .expect(200);
    expect(detailWithBookmark.body.viewer.bookmarked).toBe(true);

    const removed = await otherAgent
      .post(`/institutions/${activeInstitutionId}/bookmark`)
      .expect(201);
    expect(removed.body).toEqual({ bookmarked: false });
    const afterRemove = await otherAgent.get('/me/bookmarks').expect(200);
    expect(afterRemove.body.bookmarks).toEqual([]);

    const inactiveAdded = await otherAgent
      .post(`/institutions/${inactiveInstitutionId}/bookmark`)
      .expect(201);
    expect(inactiveAdded.body).toEqual({ bookmarked: true });
    const inactiveList = await otherAgent.get('/me/bookmarks').expect(200);
    expect(inactiveList.body.bookmarks).toEqual([
      expect.objectContaining({
        institutionId: inactiveInstitutionId,
        isAvailable: false,
      }),
    ]);
    await otherAgent
      .post('/institutions/00000000-0000-4000-8000-000000000000/bookmark')
      .expect(404);
  });

  it('menampilkan laporan sendiri, alasan moderasi, penolakan, dan menyembunyikan data internal (AC-USR-01–03)', async () => {
    const archivedFixture = await prisma.report.create({
      data: {
        institutionId: activeInstitutionId,
        reporterId,
        description: `Laporan akan diarsipkan ${runId}`,
        locationDetail: `Lokasi arsip ${runId}`,
        status: 'submitted',
      },
    });
    createdReportIds.push(archivedFixture.id);
    const reason = `Spam duplikat moderasi ${runId}`;
    await adminAgent
      .post(`/admin/moderation/reports/${archivedFixture.id}/archive`)
      .send({ reason })
      .expect(201);

    const archivedDetail = await reporterAgent
      .get(`/me/reports/${archivedFixture.id}`)
      .expect(200);
    expect(archivedDetail.body.report).toMatchObject({
      status: 'archived',
      moderationReason: reason,
    });
    expect(archivedDetail.body.report.timeline).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ toStatus: 'archived', reason }),
      ]),
    );
    await otherAgent.get(`/me/reports/${archivedFixture.id}`).expect(404);

    const rejectedFixture = await prisma.report.create({
      data: {
        institutionId: activeInstitutionId,
        reporterId,
        description: `Laporan ditolak ${runId}`,
        locationDetail: `Lokasi ditolak ${runId}`,
        status: 'rejected',
        rejectionReason: 'Tidak valid saat tinjau bukti.',
      },
    });
    createdReportIds.push(rejectedFixture.id);
    await prisma.reportStatusHistory.create({
      data: {
        reportId: rejectedFixture.id,
        fromStatus: 'submitted',
        toStatus: 'rejected',
        changedBy: adminId,
        reason: 'Tidak valid saat tinjau bukti.',
      },
    });
    const rejectedDetail = await reporterAgent
      .get(`/me/reports/${rejectedFixture.id}`)
      .expect(200);
    expect(rejectedDetail.body.report).toMatchObject({
      status: 'rejected',
      rejectionReason: 'Tidak valid saat tinjau bukti.',
    });
    const rejectedText = JSON.stringify(rejectedDetail.body);
    expect(rejectedText).not.toContain('Admin Community E2E');
    expect(rejectedText).not.toContain('Auditor Community E2E');
  });
});
