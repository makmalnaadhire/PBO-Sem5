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

describe('Audit log API (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let auditorId = '';
  let adminToken = '';
  let userToken = '';
  let auditorToken = '';
  let uniqueAction = '';
  let auditorLogOneId = '';
  let auditorLogTwoId = '';
  let adminLogId = '';
  let userLogId = '';
  const createdUserIds: string[] = [];

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);

    const runId = randomUUID();
    uniqueAction = `qa.audit.${runId.slice(0, 8)}`;
    const admin = await prisma.user.create({
      data: {
        email: `e2e-auditlog-admin-${runId}@edutrax.test`,
        passwordHash: 'unused',
        fullName: 'Admin Audit Log',
        role: 'admin',
        status: 'active',
      },
    });
    const user = await prisma.user.create({
      data: {
        email: `e2e-auditlog-user-${runId}@edutrax.test`,
        passwordHash: 'unused',
        fullName: 'Pengguna Audit Log',
        role: 'user',
        status: 'active',
      },
    });
    const auditor = await prisma.user.create({
      data: {
        email: `e2e-auditlog-auditor-${runId}@edutrax.test`,
        passwordHash: 'unused',
        fullName: 'Auditor Audit Log',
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
    auditorId = auditor.id;
    createdUserIds.push(admin.id, user.id, auditor.id);

    adminToken = randomBytes(32).toString('base64url');
    userToken = randomBytes(32).toString('base64url');
    auditorToken = randomBytes(32).toString('base64url');
    await prisma.session.createMany({
      data: [
        {
          userId: admin.id,
          tokenHash: createHash('sha256')
            .update(adminToken)
            .digest('hex'),
          expiresAt: new Date(Date.now() + SESSION_TTL_MS),
        },
        {
          userId: user.id,
          tokenHash: createHash('sha256')
            .update(userToken)
            .digest('hex'),
          expiresAt: new Date(Date.now() + SESSION_TTL_MS),
        },
        {
          userId: auditor.id,
          tokenHash: createHash('sha256')
            .update(auditorToken)
            .digest('hex'),
          expiresAt: new Date(Date.now() + SESSION_TTL_MS),
        },
      ],
    });

    const metadata = {
      password: 'JANGAN-TAMPILKAN-PASSWORD',
      token: 'JANGAN-TAMPILKAN-TOKEN',
      reporterName: 'Pelapor Rahasia Audit Log',
      reporterEmail: 'rahasia-auditlog@edutrax.test',
    };
    const entityOne = randomUUID();
    const entityFour = randomUUID();
    const auditorLogOne = await prisma.auditLog.create({
      data: {
        actorId: auditor.id,
        action: uniqueAction,
        entityType: 'audit',
        entityId: entityOne,
        metadata,
        createdAt: new Date('2030-05-20T16:30:00.000Z'),
      },
    });
    auditorLogOneId = auditorLogOne.id;
    const auditorLogTwo = await prisma.auditLog.create({
      data: {
        actorId: auditor.id,
        action: uniqueAction,
        entityType: 'user',
        entityId: auditor.id,
        metadata,
        createdAt: new Date('2030-05-22T02:00:00.000Z'),
      },
    });
    auditorLogTwoId = auditorLogTwo.id;
    const adminLog = await prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: uniqueAction,
        entityType: 'auditor_profile',
        entityId: auditor.id,
        metadata,
        createdAt: new Date('2030-05-21T05:00:00.000Z'),
      },
    });
    adminLogId = adminLog.id;
    const userLog = await prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: uniqueAction,
        entityType: 'report',
        entityId: entityFour,
        metadata,
        createdAt: new Date('2030-05-21T06:00:00.000Z'),
      },
    });
    userLogId = userLog.id;
  });

  afterAll(async () => {
    if (!prisma) {
      await app?.close();
      return;
    }
    const logIds = [
      auditorLogOneId,
      auditorLogTwoId,
      adminLogId,
      userLogId,
    ].filter(Boolean);
    if (logIds.length > 0) {
      await prisma.auditLog.deleteMany({ where: { id: { in: logIds } } });
    }
    if (createdUserIds.length > 0) {
      await prisma.session.deleteMany({
        where: { userId: { in: createdUserIds } },
      });
      await prisma.auditorProfile.deleteMany({
        where: { userId: { in: createdUserIds } },
      });
      await prisma.user.deleteMany({
        where: { id: { in: createdUserIds } },
      });
    }
    await app.close();
  });

  it('menolak tamu dan pengguna, lalu membatasi auditor hanya ke aktivitas sendiri', async () => {
    await request(app.getHttpServer()).get('/audit-logs').expect(401);

    const userResponse = await request(app.getHttpServer())
      .get('/audit-logs')
      .set('Cookie', `${SESSION_COOKIE}=${userToken}`)
      .expect(403);
    expect(userResponse.body.code).toBe('FORBIDDEN_ROLE');

    const auditorResponse = await request(app.getHttpServer())
      .get(`/audit-logs?action=${encodeURIComponent(uniqueAction)}`)
      .set('Cookie', `${SESSION_COOKIE}=${auditorToken}`)
      .expect(200);
    expect(auditorResponse.body.items).toHaveLength(2);
    expect(
      auditorResponse.body.items.map((item: { id: string }) => item.id),
    ).toEqual([auditorLogTwoId, auditorLogOneId]);
    expect(auditorResponse.body.actions).toEqual([uniqueAction]);
    for (const item of auditorResponse.body.items as Array<{
      action: string;
      entityType: string;
      entityId: string;
      createdAt: string;
      actor: { id: string; fullName: string; role: string };
      metadata?: unknown;
      id: string;
    }>) {
      expect(item.action).toBe(uniqueAction);
      expect(item.actor).toMatchObject({
        id: auditorId,
        fullName: 'Auditor Audit Log',
        role: 'auditor',
      });
      expect(item.actor).not.toHaveProperty('email');
      expect(item).not.toHaveProperty('metadata');
      expect(Number.isNaN(Date.parse(item.createdAt))).toBe(false);
      expect(item.entityType).toBeTruthy();
      expect(item.entityId).toBeTruthy();
      expect(item.id).toBeTruthy();
    }
    const rawAuditor = JSON.stringify(auditorResponse.body);
    expect(rawAuditor).not.toContain('JANGAN-TAMPILKAN-PASSWORD');
    expect(rawAuditor).not.toContain('JANGAN-TAMPILKAN-TOKEN');
    expect(rawAuditor).not.toContain('Pelapor Rahasia Audit Log');
    expect(rawAuditor).not.toContain('rahasia-auditlog@edutrax.test');
    expect(rawAuditor).not.toContain(adminLogId);
    expect(rawAuditor).not.toContain(userLogId);

    const auditorDateFilter = await request(app.getHttpServer())
      .get(
        `/audit-logs?action=${encodeURIComponent(uniqueAction)}&from=2030-05-21&to=2030-05-21`,
      )
      .set('Cookie', `${SESSION_COOKIE}=${auditorToken}`)
      .expect(200);
    expect(auditorDateFilter.body.items).toHaveLength(1);
    expect(auditorDateFilter.body.items[0].id).toBe(auditorLogOneId);
  });

  it('memberi admin semua catatan dengan filter aksi, tanggal WITA, dan pagination', async () => {
    const pageOne = await request(app.getHttpServer())
      .get(
        `/audit-logs?action=${encodeURIComponent(uniqueAction)}&page=1&pageSize=2`,
      )
      .set('Cookie', `${SESSION_COOKIE}=${adminToken}`)
      .expect(200);
    expect(pageOne.body).toMatchObject({
      page: 1,
      pageSize: 2,
      total: 4,
      totalPages: 2,
    });
    expect(pageOne.body.items).toHaveLength(2);
    expect(pageOne.body.actions).toContain(uniqueAction);
    expect(pageOne.body.items[0].id).toBe(auditorLogTwoId);
    const rawAdmin = JSON.stringify(pageOne.body);
    expect(rawAdmin).not.toContain('JANGAN-TAMPILKAN-PASSWORD');
    expect(rawAdmin).not.toContain('JANGAN-TAMPILKAN-TOKEN');
    expect(rawAdmin).not.toContain('Pelapor Rahasia Audit Log');
    expect(rawAdmin).not.toContain('rahasia-auditlog@edutrax.test');

    const pageTwo = await request(app.getHttpServer())
      .get(
        `/audit-logs?action=${encodeURIComponent(uniqueAction)}&page=2&pageSize=2`,
      )
      .set('Cookie', `${SESSION_COOKIE}=${adminToken}`)
      .expect(200);
    expect(pageTwo.body.items).toHaveLength(2);
    expect(pageTwo.body.page).toBe(2);
    expect(
      pageTwo.body.items.map((item: { id: string }) => item.id),
    ).toEqual([adminLogId, auditorLogOneId]);

    const witaDayFilter = await request(app.getHttpServer())
      .get(
        `/audit-logs?action=${encodeURIComponent(uniqueAction)}&from=2030-05-21&to=2030-05-21&pageSize=100`,
      )
      .set('Cookie', `${SESSION_COOKIE}=${adminToken}`)
      .expect(200);
    expect(witaDayFilter.body.total).toBe(3);
    expect(
      witaDayFilter.body.items.map((item: { id: string }) => item.id),
    ).toEqual([userLogId, adminLogId, auditorLogOneId]);

    const actionsFilter = await request(app.getHttpServer())
      .get(
        `/audit-logs?action=${encodeURIComponent(uniqueAction)}&from=2030-05-22&to=2030-05-22&pageSize=100`,
      )
      .set('Cookie', `${SESSION_COOKIE}=${adminToken}`)
      .expect(200);
    expect(actionsFilter.body.total).toBe(1);
    expect(actionsFilter.body.items[0].id).toBe(auditorLogTwoId);

    const invalidRange = await request(app.getHttpServer())
      .get('/audit-logs?from=2030-05-22&to=2030-05-21')
      .set('Cookie', `${SESSION_COOKIE}=${adminToken}`)
      .expect(400);
    expect(invalidRange.body.code).toBe('VALIDATION_ERROR');
    expect(invalidRange.body.fieldErrors.from).toBeDefined();

    const invalidDate = await request(app.getHttpServer())
      .get('/audit-logs?from=21-05-2030')
      .set('Cookie', `${SESSION_COOKIE}=${adminToken}`)
      .expect(400);
    expect(invalidDate.body.code).toBe('VALIDATION_ERROR');
    expect(invalidDate.body.fieldErrors.from).toBeDefined();
  });
});
