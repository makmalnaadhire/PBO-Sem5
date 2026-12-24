import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.util.js';
import { CredentialStorageService } from '../src/auth/credential-storage.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const PDF_BUFFER = Buffer.from(
  '%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n',
);

describe('Auditor verification (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let credentialStorage: CredentialStorageService;
  let adminAgent: request.Agent;
  let userAgent: request.Agent;
  let activeAuditorAgent: request.Agent;
  let pendingAgentOne: request.Agent;
  let pendingAgentTwo: request.Agent;
  let adminId: string;
  let pendingOneId: string;
  let pendingTwoId: string;
  let pendingOneCredentialId: string;
  let activeAuditorId: string;
  let activeInstitutionId: string;
  let inactiveInstitutionId: string;
  const runId = randomUUID();
  const createdUserIds: string[] = [];
  const createdCredentialIds: string[] = [];
  const createdInstitutionIds: string[] = [];
  const createdStorageKeys: string[] = [];

  const uniqueEmail = (prefix: string) =>
    `e2e-verify-${prefix}-${randomUUID()}@edutrax.test`;

  async function login(email: string, password: string): Promise<request.Agent> {
    const agent = request.agent(app.getHttpServer());
    await agent.post('/auth/login').send({ email, password }).expect(200);
    return agent;
  }

  async function registerAuditor(prefix: string) {
    const email = uniqueEmail(prefix);
    const password = 'AuditorVerify123!';
    const agent = request.agent(app.getHttpServer());
    const response = await agent
      .post('/auth/register/auditor')
      .field('fullName', `Auditor ${prefix} E2E`)
      .field('email', email)
      .field('password', password)
      .attach('credential', PDF_BUFFER, {
        filename: 'kredensial.pdf',
        contentType: 'application/pdf',
      })
      .expect(201);
    const userId: string = response.body.user.id;
    createdUserIds.push(userId);
    const credential = await prisma.auditorCredential.findFirstOrThrow({
      where: { auditorUserId: userId },
    });
    createdCredentialIds.push(credential.id);
    createdStorageKeys.push(credential.storageKey);
    return { agent, userId, credentialId: credential.id, email, password };
  }

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
    credentialStorage = app.get(CredentialStorageService);

    const adminEmail = uniqueEmail('admin');
    const adminPassword = 'AdminVerify123!';
    const admin = await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: await hashPassword(adminPassword),
        fullName: 'Admin Verify E2E',
        role: 'admin',
        status: 'active',
      },
    });
    adminId = admin.id;
    createdUserIds.push(admin.id);

    const userEmail = uniqueEmail('user');
    const userPassword = 'UserVerify123!';
    const user = await prisma.user.create({
      data: {
        email: userEmail,
        passwordHash: await hashPassword(userPassword),
        fullName: 'Pengguna Verify E2E',
        role: 'user',
        status: 'active',
      },
    });
    createdUserIds.push(user.id);

    const activeAuditorEmail = uniqueEmail('active-auditor');
    const activeAuditorPassword = 'ActiveAuditor123!';
    const activeAuditor = await prisma.user.create({
      data: {
        email: activeAuditorEmail,
        passwordHash: await hashPassword(activeAuditorPassword),
        fullName: 'Auditor Aktif Lain E2E',
        role: 'auditor',
        status: 'active',
      },
    });
    activeAuditorId = activeAuditor.id;
    createdUserIds.push(activeAuditor.id);
    await prisma.auditorProfile.create({
      data: {
        userId: activeAuditor.id,
        verifiedBy: admin.id,
        verifiedAt: new Date(),
      },
    });

    const activeInstitution = await prisma.institution.create({
      data: {
        name: `Institusi Verifikasi ${runId}`,
        slug: `institusi-verifikasi-${runId}`,
        address: 'Jl. Verifikasi Aktif',
        city: 'Balikpapan',
        description: 'Institusi aktif untuk verifikasi auditor.',
        isActive: true,
      },
    });
    activeInstitutionId = activeInstitution.id;
    createdInstitutionIds.push(activeInstitution.id);

    const inactiveInstitution = await prisma.institution.create({
      data: {
        name: `Institusi Verifikasi Nonaktif ${runId}`,
        slug: `institusi-verifikasi-nonaktif-${runId}`,
        address: 'Jl. Verifikasi Nonaktif',
        city: 'Balikpapan',
        description: 'Institusi nonaktif untuk verifikasi auditor.',
        isActive: false,
      },
    });
    inactiveInstitutionId = inactiveInstitution.id;
    createdInstitutionIds.push(inactiveInstitution.id);

    const registeredOne = await registerAuditor('satu');
    pendingOneId = registeredOne.userId;
    pendingAgentOne = registeredOne.agent;
    pendingOneCredentialId = registeredOne.credentialId;
    const registeredTwo = await registerAuditor('dua');
    pendingTwoId = registeredTwo.userId;
    pendingAgentTwo = registeredTwo.agent;

    adminAgent = await login(adminEmail, adminPassword);
    userAgent = await login(userEmail, userPassword);
    activeAuditorAgent = await login(activeAuditorEmail, activeAuditorPassword);
  });

  afterAll(async () => {
    if (!prisma) {
      await app?.close();
      return;
    }
    for (const key of createdStorageKeys) {
      await credentialStorage.remove(key).catch(() => undefined);
    }
    await prisma.auditLog.deleteMany({
      where: {
        OR: [
          { actorId: { in: createdUserIds } },
          {
            entityId: {
              in: [...createdUserIds, ...createdCredentialIds],
            },
          },
        ],
      },
    });
    await prisma.session.deleteMany({
      where: { userId: { in: createdUserIds } },
    });
    await prisma.auditorCredential.deleteMany({
      where: { id: { in: createdCredentialIds } },
    });
    await prisma.auditorProfile.deleteMany({
      where: { userId: { in: createdUserIds } },
    });
    await prisma.institution.deleteMany({
      where: { id: { in: createdInstitutionIds } },
    });
    await prisma.user.deleteMany({
      where: { id: { in: createdUserIds } },
    });
    await app.close();
  });

  it('membatasi daftar dan verifikasi auditor hanya untuk admin (ADM-01)', async () => {
    await request(app.getHttpServer()).get('/admin/auditors').expect(401);
    for (const agent of [userAgent, activeAuditorAgent, pendingAgentOne]) {
      await agent.get('/admin/auditors').expect(403);
      await agent
        .patch(`/admin/auditors/${pendingOneId}/verification`)
        .send({ action: 'approve' })
        .expect(403);
    }

    const pendingList = await adminAgent.get('/admin/auditors').expect(200);
    const pendingIds = pendingList.body.auditors.map(
      (row: { userId: string }) => row.userId,
    );
    expect(pendingIds).toEqual(expect.arrayContaining([pendingOneId, pendingTwoId]));
    for (const row of pendingList.body.auditors as Array<{
      userId: string;
      status: string;
      credentials: Array<{ id: string }>;
    }>) {
      expect(row.status).toBe('pending');
      expect(row.credentials.length).toBeGreaterThan(0);
    }

    const activeList = await adminAgent
      .get('/admin/auditors?status=active')
      .expect(200);
    expect(
      activeList.body.auditors.some(
        (row: { userId: string }) => row.userId === activeAuditorId,
      ),
    ).toBe(true);
    expect(
      activeList.body.auditors.some(
        (row: { userId: string }) => row.userId === pendingOneId,
      ),
    ).toBe(false);

    const invalidFilter = await adminAgent
      .get('/admin/auditors?status=tidak-ada')
      .expect(400);
    expect(invalidFilter.body.code).toBe('VALIDATION_ERROR');
  });

  it('membatasi akses kredensial: admin tercatat, pemilik boleh, pihak lain ditolak (AC-VER-03)', async () => {
    await request(app.getHttpServer())
      .get(`/admin/auditors/${pendingOneId}/credentials/${pendingOneCredentialId}`)
      .expect(401);

    const adminDownload = await adminAgent
      .get(`/admin/auditors/${pendingOneId}/credentials/${pendingOneCredentialId}`)
      .expect(200);
    expect(adminDownload.headers['content-type']).toContain('application/pdf');
    expect(Buffer.compare(adminDownload.body as Buffer, PDF_BUFFER)).toBe(0);
    const audit = await prisma.auditLog.findFirst({
      where: {
        actorId: adminId,
        action: 'auditor.credential.viewed',
        entityId: pendingOneCredentialId,
      },
    });
    expect(audit).not.toBeNull();

    const ownerDownload = await pendingAgentOne
      .get(`/auditor/credentials/${pendingOneCredentialId}`)
      .expect(200);
    expect(Buffer.compare(ownerDownload.body as Buffer, PDF_BUFFER)).toBe(0);
    const ownerAudit = await prisma.auditLog.findFirst({
      where: {
        actorId: pendingOneId,
        action: 'auditor.credential.viewed',
        entityId: pendingOneCredentialId,
      },
    });
    expect(ownerAudit).not.toBeNull();

    const otherDownload = await activeAuditorAgent
      .get(`/auditor/credentials/${pendingOneCredentialId}`)
      .expect(403);
    expect(otherDownload.body.code).toBe('CREDENTIAL_ACCESS_DENIED');
    await userAgent
      .get(`/auditor/credentials/${pendingOneCredentialId}`)
      .expect(403);
    await request(app.getHttpServer())
      .get(`/auditor/credentials/${pendingOneCredentialId}`)
      .expect(401);

    await adminAgent
      .get(`/admin/auditors/${pendingTwoId}/credentials/${pendingOneCredentialId}`)
      .expect(404);
  });

  it('mengaktifkan auditor valid dan menolak pengajuan dengan alasan (AC-VER-01–02)', async () => {
    const missingReason = await adminAgent
      .patch(`/admin/auditors/${pendingTwoId}/verification`)
      .send({ action: 'reject' })
      .expect(400);
    expect(missingReason.body.code).toBe('VALIDATION_ERROR');
    expect(missingReason.body.fieldErrors.rejectionReason).toBeDefined();

    const invalidHome = await adminAgent
      .patch(`/admin/auditors/${pendingOneId}/verification`)
      .send({ action: 'approve', homeInstitutionId: inactiveInstitutionId })
      .expect(400);
    expect(invalidHome.body.code).toBe('INVALID_HOME_INSTITUTION');

    const approved = await adminAgent
      .patch(`/admin/auditors/${pendingOneId}/verification`)
      .send({ action: 'approve', homeInstitutionId: activeInstitutionId })
      .expect(200);
    expect(approved.body.auditor).toMatchObject({
      userId: pendingOneId,
      status: 'active',
      rejectionReason: null,
      homeInstitution: { id: activeInstitutionId },
    });
    const storedApproved = await prisma.user.findUniqueOrThrow({
      where: { id: pendingOneId },
      include: { auditorProfile: true },
    });
    expect(storedApproved.status).toBe('active');
    expect(storedApproved.auditorProfile?.verifiedBy).toBe(adminId);
    expect(storedApproved.auditorProfile?.homeInstitutionId).toBe(
      activeInstitutionId,
    );
    expect(
      await prisma.auditLog.count({
        where: {
          actorId: adminId,
          action: 'auditor.verified',
          entityId: pendingOneId,
        },
      }),
    ).toBe(1);

    const reapprove = await adminAgent
      .patch(`/admin/auditors/${pendingOneId}/verification`)
      .send({ action: 'approve' })
      .expect(409);
    expect(reapprove.body.code).toBe('AUDITOR_NOT_PENDING');

    const rejectReason = `Kredensial tidak terbaca ${runId}`;
    const rejected = await adminAgent
      .patch(`/admin/auditors/${pendingTwoId}/verification`)
      .send({
        action: 'reject',
        rejectionReason: rejectReason,
        homeInstitutionId: null,
      })
      .expect(200);
    expect(rejected.body.auditor).toMatchObject({
      userId: pendingTwoId,
      status: 'rejected',
      rejectionReason: rejectReason,
      homeInstitution: null,
    });
    expect(
      await prisma.auditLog.count({
        where: {
          actorId: adminId,
          action: 'auditor.rejected',
          entityId: pendingTwoId,
        },
      }),
    ).toBe(1);

    const statusView = await pendingAgentTwo.get('/auth/me').expect(200);
    expect(statusView.body.user).toMatchObject({
      status: 'rejected',
      role: 'auditor',
    });
    expect(statusView.body.auditorProfile).toMatchObject({
      rejectionReason: rejectReason,
    });

    const assignmentOverview = await adminAgent.get('/admin/audits').expect(200);
    const candidateIds = assignmentOverview.body.auditors.map(
      (row: { userId: string }) => row.userId,
    );
    expect(candidateIds).toContain(pendingOneId);
    expect(candidateIds).not.toContain(pendingTwoId);
    const approvedCandidate = assignmentOverview.body.auditors.find(
      (row: { userId: string }) => row.userId === pendingOneId,
    );
    expect(approvedCandidate.homeInstitution).toEqual({
      id: activeInstitutionId,
      name: `Institusi Verifikasi ${runId}`,
    });

    await adminAgent
      .patch('/admin/auditors/00000000-0000-4000-8000-000000000000/verification')
      .send({ action: 'approve' })
      .expect(404);
  });
});
