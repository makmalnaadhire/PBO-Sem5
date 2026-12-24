import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.util.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

interface TemplateItemBody {
  indicatorId: string;
  zoneName: string;
  zoneDescription: string | null;
  zoneSortOrder: number;
  indicatorName: string;
  indicatorDescription: string | null;
  indicatorSortOrder: number;
  weight: number;
}

interface TemplateVersionBody {
  id: string;
  versionNumber: number;
  status: string;
  notes: string | null;
  activatedAt: string | null;
  itemCount: number;
  totalWeight: number;
  items: TemplateItemBody[];
}

function itemFor(
  version: TemplateVersionBody | null,
  indicatorId: string,
): TemplateItemBody | undefined {
  return version?.items.find((item) => item.indicatorId === indicatorId);
}

describe('Master audit (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminAgent: request.Agent;
  let userAgent: request.Agent;
  let auditorAgent: request.Agent;
  let pendingAuditorAgent: request.Agent;
  let adminId: string;
  const runId = randomUUID();
  const createdUserIds: string[] = [];
  const createdZoneIds: string[] = [];
  const createdIndicatorIds: string[] = [];
  const createdVersionIds: string[] = [];
  let previousActiveVersionId: string | null = null;
  let preExistingActiveIndicatorIds: string[] = [];

  const uniqueEmail = (prefix: string) =>
    `e2e-master-${prefix}-${randomUUID()}@edutrax.test`;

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

    const existingActive =
      await prisma.checklistTemplateVersion.findFirst({
        where: { status: 'active' },
        select: { id: true },
      });
    previousActiveVersionId = existingActive?.id ?? null;
    const preExistingActiveIndicators = await prisma.indicator.findMany({
      where: { isActive: true },
      select: { id: true },
    });
    preExistingActiveIndicatorIds = preExistingActiveIndicators.map(
      (indicator) => indicator.id,
    );
    if (preExistingActiveIndicatorIds.length > 0) {
      await prisma.indicator.updateMany({
        where: { id: { in: preExistingActiveIndicatorIds } },
        data: { isActive: false },
      });
    }

    const adminEmail = uniqueEmail('admin');
    const adminPassword = 'AdminMaster123!';
    const admin = await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: await hashPassword(adminPassword),
        fullName: 'Admin Master Audit E2E',
        role: 'admin',
        status: 'active',
      },
    });
    adminId = admin.id;
    createdUserIds.push(admin.id);

    const userEmail = uniqueEmail('user');
    const userPassword = 'UserMaster123!';
    const user = await prisma.user.create({
      data: {
        email: userEmail,
        passwordHash: await hashPassword(userPassword),
        fullName: 'Pengguna Master Audit E2E',
        role: 'user',
        status: 'active',
      },
    });
    createdUserIds.push(user.id);

    const auditorEmail = uniqueEmail('auditor');
    const auditorPassword = 'AuditorMaster123!';
    const auditor = await prisma.user.create({
      data: {
        email: auditorEmail,
        passwordHash: await hashPassword(auditorPassword),
        fullName: 'Auditor Master Audit E2E',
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
    const pendingPassword = 'PendingMaster123!';
    const pending = await prisma.user.create({
      data: {
        email: pendingEmail,
        passwordHash: await hashPassword(pendingPassword),
        fullName: 'Auditor Pending E2E',
        role: 'auditor',
        status: 'pending',
      },
    });
    createdUserIds.push(pending.id);
    await prisma.auditorProfile.create({ data: { userId: pending.id } });

    adminAgent = await loginUser(adminEmail, adminPassword);
    userAgent = await loginUser(userEmail, userPassword);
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
          {
            entityId: {
              in: [
                ...createdZoneIds,
                ...createdIndicatorIds,
                ...createdVersionIds,
              ],
            },
          },
        ],
      },
    });
    await prisma.session.deleteMany({
      where: { userId: { in: createdUserIds } },
    });
    await prisma.auditorProfile.deleteMany({
      where: { userId: { in: createdUserIds } },
    });
    await prisma.weight.deleteMany({
      where: {
        OR: [
          { templateVersionId: { in: createdVersionIds } },
          { indicatorId: { in: createdIndicatorIds } },
        ],
      },
    });
    await prisma.checklistTemplateVersion.deleteMany({
      where: {
        OR: [
          { id: { in: createdVersionIds } },
          { createdBy: { in: createdUserIds } },
        ],
      },
    });
    await prisma.indicator.deleteMany({
      where: { id: { in: createdIndicatorIds } },
    });
    await prisma.zone.deleteMany({ where: { id: { in: createdZoneIds } } });
    if (preExistingActiveIndicatorIds.length > 0) {
      await prisma.indicator.updateMany({
        where: { id: { in: preExistingActiveIndicatorIds } },
        data: { isActive: true },
      });
    }
    if (previousActiveVersionId) {
      await prisma.checklistTemplateVersion.updateMany({
        where: {
          id: previousActiveVersionId,
          status: 'archived',
        },
        data: { status: 'active' },
      });
    }
    await prisma.user.deleteMany({
      where: { id: { in: createdUserIds } },
    });
    await app.close();
  });

  let zoneAId: string;
  let zoneBId: string;
  let zoneCId: string;
  let indicatorA1Id: string;
  let indicatorA2Id: string;
  let indicatorB1Id: string;
  let indicatorInactiveId: string;
  let indicatorInInactiveZoneId: string;
  let firstVersionId: string;
  let secondVersionId: string;

  it('membatasi master audit hanya untuk admin dan auditor aktif hanya bisa membaca (AC-MST-02)', async () => {
    await request(app.getHttpServer()).get('/admin/master-audit').expect(401);
    await request(app.getHttpServer())
      .get('/auditor/master-audit')
      .expect(401);

    const fakeId = '00000000-0000-4000-8000-000000000000';
    for (const agent of [
      userAgent,
      auditorAgent,
      pendingAuditorAgent,
    ]) {
      const overview = await agent.get('/admin/master-audit').expect(403);
      expect(overview.body.code).toBe('FORBIDDEN_ROLE');

      await agent
        .post('/admin/master-audit/zones')
        .send({ name: `Ditolak ${randomUUID()}` })
        .expect(403);
      await agent
        .patch(`/admin/master-audit/zones/${fakeId}`)
        .send({ name: 'Ditolak' })
        .expect(403);
      await agent
        .post(`/admin/master-audit/zones/${fakeId}/indicators`)
        .send({ name: 'Ditolak' })
        .expect(403);
      await agent
        .patch(`/admin/master-audit/indicators/${fakeId}`)
        .send({ isActive: false })
        .expect(403);
      await agent
        .put('/admin/master-audit/draft')
        .send({
          items: [{ indicatorId: fakeId, weight: 1 }],
        })
        .expect(403);
      await agent.post('/admin/master-audit/draft/publish').expect(403);
    }

    await userAgent.get('/auditor/master-audit').expect(403);
    await adminAgent.get('/auditor/master-audit').expect(403);
    const pending = await pendingAuditorAgent
      .get('/auditor/master-audit')
      .expect(403);
    expect(pending.body.code).toBe('ACCOUNT_NOT_ACTIVE');

    const active = await auditorAgent.get('/auditor/master-audit').expect(200);
    expect(active.body).toHaveProperty('template');
  });

  it('mengelola zona dan indikator aktif/nonaktif dengan validasi dan audit log (ADM-08)', async () => {
    const invalidZone = await adminAgent
      .post('/admin/master-audit/zones')
      .send({ name: '', sortOrder: -1 })
      .expect(400);
    expect(invalidZone.body.code).toBe('VALIDATION_ERROR');
    expect(invalidZone.body.fieldErrors.name).toBeDefined();
    expect(invalidZone.body.fieldErrors.sortOrder).toBeDefined();

    const fractionalZone = await adminAgent
      .post('/admin/master-audit/zones')
      .send({ name: `Zona Pecahan ${runId}`, sortOrder: 1.5 })
      .expect(400);
    expect(fractionalZone.body.fieldErrors.sortOrder).toBeDefined();

    const zoneAName = `Zona Parkir ${runId}`;
    const zoneA = await adminAgent
      .post('/admin/master-audit/zones')
      .send({
        name: zoneAName,
        description: 'Area parkir dan jalur masuk',
        sortOrder: 1,
      })
      .expect(201);
    zoneAId = zoneA.body.zone.id;
    createdZoneIds.push(zoneAId);
    expect(zoneA.body.zone).toMatchObject({
      name: zoneAName,
      description: 'Area parkir dan jalur masuk',
      sortOrder: 1,
      isActive: true,
    });

    const zoneAudit = await prisma.auditLog.findFirst({
      where: {
        actorId: adminId,
        action: 'zone.created',
        entityId: zoneAId,
      },
    });
    expect(zoneAudit).not.toBeNull();

    const duplicateZone = await adminAgent
      .post('/admin/master-audit/zones')
      .send({ name: zoneAName.toUpperCase(), sortOrder: 2 })
      .expect(409);
    expect(duplicateZone.body.code).toBe('ZONE_NAME_TAKEN');
    expect(duplicateZone.body.fieldErrors.name).toBeDefined();

    const zoneB = await adminAgent
      .post('/admin/master-audit/zones')
      .send({
        name: `Zona Sirkulasi ${runId}`,
        description: 'Jalur pejalan kaki dan lorong',
        sortOrder: 2,
      })
      .expect(201);
    zoneBId = zoneB.body.zone.id;
    createdZoneIds.push(zoneBId);

    const zoneC = await adminAgent
      .post('/admin/master-audit/zones')
      .send({
        name: `Zona Arsip ${runId}`,
        sortOrder: 3,
        isActive: false,
      })
      .expect(201);
    zoneCId = zoneC.body.zone.id;
    createdZoneIds.push(zoneCId);
    expect(zoneC.body.zone.isActive).toBe(false);

    const emptyUpdate = await adminAgent
      .patch(`/admin/master-audit/zones/${zoneAId}`)
      .send({})
      .expect(400);
    expect(emptyUpdate.body.fieldErrors.form).toBeDefined();

    const missingZone = await adminAgent
      .patch('/admin/master-audit/zones/00000000-0000-4000-8000-000000000000')
      .send({ name: 'Tidak Ada' })
      .expect(404);
    expect(missingZone.body.code).toBe('ZONE_NOT_FOUND');

    const invalidIndicator = await adminAgent
      .post(`/admin/master-audit/zones/${zoneAId}/indicators`)
      .send({ name: '', sortOrder: 0 })
      .expect(400);
    expect(invalidIndicator.body.fieldErrors.name).toBeDefined();

    const indicatorToMissingZone = await adminAgent
      .post(
        '/admin/master-audit/zones/00000000-0000-4000-8000-000000000000/indicators',
      )
      .send({ name: `Indikator Yatim ${runId}` })
      .expect(404);
    expect(indicatorToMissingZone.body.code).toBe('ZONE_NOT_FOUND');

    const indicatorA1 = await adminAgent
      .post(`/admin/master-audit/zones/${zoneAId}/indicators`)
      .send({
        name: `Jalur masuk ${runId}`,
        description: 'Lebar jalur dan kemiringan',
        sortOrder: 1,
      })
      .expect(201);
    indicatorA1Id = indicatorA1.body.indicator.id;
    createdIndicatorIds.push(indicatorA1Id);
    expect(indicatorA1.body.indicator).toMatchObject({
      zoneId: zoneAId,
      isActive: true,
    });

    const indicatorAudit = await prisma.auditLog.findFirst({
      where: {
        actorId: adminId,
        action: 'indicator.created',
        entityId: indicatorA1Id,
      },
    });
    expect(indicatorAudit).not.toBeNull();

    const duplicateIndicator = await adminAgent
      .post(`/admin/master-audit/zones/${zoneAId}/indicators`)
      .send({
        name: `JALUR MASUK ${runId}`,
        sortOrder: 2,
      })
      .expect(409);
    expect(duplicateIndicator.body.code).toBe('INDICATOR_NAME_TAKEN');
    expect(duplicateIndicator.body.fieldErrors.name).toBeDefined();

    const indicatorA2 = await adminAgent
      .post(`/admin/master-audit/zones/${zoneAId}/indicators`)
      .send({ name: `Ramp ${runId}`, sortOrder: 2 })
      .expect(201);
    indicatorA2Id = indicatorA2.body.indicator.id;
    createdIndicatorIds.push(indicatorA2Id);

    const indicatorB1 = await adminAgent
      .post(`/admin/master-audit/zones/${zoneBId}/indicators`)
      .send({ name: `Lorong ${runId}`, sortOrder: 1 })
      .expect(201);
    indicatorB1Id = indicatorB1.body.indicator.id;
    createdIndicatorIds.push(indicatorB1Id);

    const indicatorInactive = await adminAgent
      .post(`/admin/master-audit/zones/${zoneAId}/indicators`)
      .send({
        name: `Indikator Nonaktif ${runId}`,
        sortOrder: 3,
        isActive: false,
      })
      .expect(201);
    indicatorInactiveId = indicatorInactive.body.indicator.id;
    createdIndicatorIds.push(indicatorInactiveId);

    const indicatorInInactiveZone = await adminAgent
      .post(`/admin/master-audit/zones/${zoneCId}/indicators`)
      .send({ name: `Indikator Zona Nonaktif ${runId}`, sortOrder: 1 })
      .expect(201);
    indicatorInInactiveZoneId = indicatorInInactiveZone.body.indicator.id;
    createdIndicatorIds.push(indicatorInInactiveZoneId);

    const updatedIndicator = await adminAgent
      .patch(`/admin/master-audit/indicators/${indicatorA1Id}`)
      .send({ description: 'Lebar jalur, kemiringan, dan permukaan', sortOrder: 0 })
      .expect(200);
    expect(updatedIndicator.body.indicator).toMatchObject({
      description: 'Lebar jalur, kemiringan, dan permukaan',
      sortOrder: 0,
      isActive: true,
    });

    const indicatorUpdateAudit = await prisma.auditLog.findFirst({
      where: {
        actorId: adminId,
        action: 'indicator.updated',
        entityId: indicatorA1Id,
      },
    });
    expect(indicatorUpdateAudit).not.toBeNull();

    const missingIndicator = await adminAgent
      .patch(
        '/admin/master-audit/indicators/00000000-0000-4000-8000-000000000000',
      )
      .send({ isActive: false })
      .expect(404);
    expect(missingIndicator.body.code).toBe('INDICATOR_NOT_FOUND');
  });

  it('menolak draft dengan bobot tidak valid tanpa mengubah draft tersimpan (ADM-09, AC-MST-04)', async () => {
    const saved = await adminAgent
      .put('/admin/master-audit/draft')
      .send({
        notes: 'Draft pertama',
        items: [
          { indicatorId: indicatorA1Id, weight: 2.5 },
          { indicatorId: indicatorA2Id, weight: 1 },
          { indicatorId: indicatorB1Id, weight: 0.5 },
        ],
      })
      .expect(200);

    const draft: TemplateVersionBody = saved.body.draftVersion;
    expect(draft).toMatchObject({
      status: 'draft',
      notes: 'Draft pertama',
      itemCount: 3,
      totalWeight: 4,
    });
    expect(itemFor(draft, indicatorA1Id)).toMatchObject({
      zoneName: `Zona Parkir ${runId}`,
      indicatorName: `Jalur masuk ${runId}`,
      weight: 2.5,
    });
    expect(itemFor(draft, indicatorInactiveId)).toBeUndefined();
    expect(itemFor(draft, indicatorInInactiveZoneId)).toBeUndefined();
    firstVersionId = draft.id;
    createdVersionIds.push(firstVersionId);

    const savedAudit = await prisma.auditLog.findFirst({
      where: {
        actorId: adminId,
        action: 'checklist_draft.saved',
        entityId: draft.id,
      },
    });
    expect(savedAudit).not.toBeNull();

    const negative = await adminAgent
      .put('/admin/master-audit/draft')
      .send({
        items: [
          { indicatorId: indicatorA1Id, weight: -1 },
          { indicatorId: indicatorA2Id, weight: 1 },
          { indicatorId: indicatorB1Id, weight: 1 },
        ],
      })
      .expect(400);
    expect(negative.body.code).toBe('VALIDATION_ERROR');
    expect(
      Object.keys(negative.body.fieldErrors).some((field) =>
        field.startsWith('items.0.weight'),
      ),
    ).toBe(true);

    const nonNumeric = await adminAgent
      .put('/admin/master-audit/draft')
      .send({
        items: [
          { indicatorId: indicatorA1Id, weight: '2' },
          { indicatorId: indicatorA2Id, weight: 1 },
          { indicatorId: indicatorB1Id, weight: 1 },
        ],
      })
      .expect(400);
    expect(
      Object.keys(nonNumeric.body.fieldErrors).some((field) =>
        field.startsWith('items.0.weight'),
      ),
    ).toBe(true);

    const missing = await adminAgent
      .put('/admin/master-audit/draft')
      .send({
        items: [
          { indicatorId: indicatorA1Id, weight: 1 },
          { indicatorId: indicatorA2Id, weight: 1 },
        ],
      })
      .expect(400);
    expect(missing.body.code).toBe('MISSING_INDICATOR_WEIGHT');
    expect(missing.body.fieldErrors.items).toBeDefined();

    const inactive = await adminAgent
      .put('/admin/master-audit/draft')
      .send({
        items: [
          { indicatorId: indicatorA1Id, weight: 1 },
          { indicatorId: indicatorA2Id, weight: 1 },
          { indicatorId: indicatorB1Id, weight: 1 },
          { indicatorId: indicatorInactiveId, weight: 1 },
        ],
      })
      .expect(400);
    expect(inactive.body.code).toBe('UNKNOWN_OR_INACTIVE_INDICATOR');
    expect(inactive.body.fieldErrors.items).toBeDefined();

    const duplicate = await adminAgent
      .put('/admin/master-audit/draft')
      .send({
        items: [
          { indicatorId: indicatorA1Id, weight: 1 },
          { indicatorId: indicatorA1Id, weight: 2 },
          { indicatorId: indicatorA2Id, weight: 1 },
          { indicatorId: indicatorB1Id, weight: 1 },
        ],
      })
      .expect(400);
    expect(duplicate.body.code).toBe('DUPLICATE_INDICATOR_WEIGHT');
    expect(duplicate.body.fieldErrors.items).toBeDefined();

    const zeroTotal = await adminAgent
      .put('/admin/master-audit/draft')
      .send({
        items: [
          { indicatorId: indicatorA1Id, weight: 0 },
          { indicatorId: indicatorA2Id, weight: 0 },
          { indicatorId: indicatorB1Id, weight: 0 },
        ],
      })
      .expect(400);
    expect(zeroTotal.body.code).toBe('INVALID_WEIGHT_TOTAL');
    expect(zeroTotal.body.fieldErrors.items).toBeDefined();

    const overview = await adminAgent.get('/admin/master-audit').expect(200);
    const unchanged: TemplateVersionBody = overview.body.draftVersion;
    expect(unchanged.totalWeight).toBe(4);
    expect(itemFor(unchanged, indicatorA1Id)?.weight).toBe(2.5);
    expect(itemFor(unchanged, indicatorA2Id)?.weight).toBe(1);
    expect(itemFor(unchanged, indicatorB1Id)?.weight).toBe(0.5);
  });

  it('menerbitkan versi aktif, menyajikan ke auditor, dan mempertahankan snapshot versi lama (ADM-09, ADM-10, AC-MST-01–04)', async () => {
    const published = await adminAgent
      .post('/admin/master-audit/draft/publish')
      .expect(201);
    const versionOne: TemplateVersionBody = published.body.templateVersion;
    expect(versionOne.id).toBe(firstVersionId);
    expect(versionOne).toMatchObject({
      status: 'active',
      itemCount: 3,
      totalWeight: 4,
      notes: 'Draft pertama',
    });
    expect(versionOne.activatedAt).toBeTruthy();

    const publishAudit = await prisma.auditLog.findFirst({
      where: {
        actorId: adminId,
        action: 'checklist_version.published',
        entityId: versionOne.id,
      },
    });
    expect(publishAudit).not.toBeNull();

    const afterPublishOverview = await adminAgent
      .get('/admin/master-audit')
      .expect(200);
    expect(afterPublishOverview.body.activeVersion.id).toBe(versionOne.id);
    expect(afterPublishOverview.body.draftVersion).toBeNull();

    const auditorView = await auditorAgent
      .get('/auditor/master-audit')
      .expect(200);
    const auditorTemplate: TemplateVersionBody = auditorView.body.template;
    expect(auditorTemplate.id).toBe(versionOne.id);
    expect(auditorTemplate.status).toBe('active');
    expect(auditorTemplate.items).toHaveLength(3);
    expect(itemFor(auditorTemplate, indicatorB1Id)).toMatchObject({
      zoneName: `Zona Sirkulasi ${runId}`,
      indicatorName: `Lorong ${runId}`,
      weight: 0.5,
    });

    const renamedZoneName = `Zona Parkir Baru ${runId}`;
    await adminAgent
      .patch(`/admin/master-audit/zones/${zoneAId}`)
      .send({ name: renamedZoneName, description: 'Nama zona diperbarui' })
      .expect(200);
    const renamedIndicatorName = `Jalur masuk baru ${runId}`;
    await adminAgent
      .patch(`/admin/master-audit/indicators/${indicatorA1Id}`)
      .send({ name: renamedIndicatorName, sortOrder: 2 })
      .expect(200);
    await adminAgent
      .patch(`/admin/master-audit/indicators/${indicatorA2Id}`)
      .send({ isActive: false })
      .expect(200);

    const addedIndicator = await adminAgent
      .post(`/admin/master-audit/zones/${zoneBId}/indicators`)
      .send({ name: `Indikator Tambahan ${runId}`, sortOrder: 2 })
      .expect(201);
    const indicatorB2Id: string = addedIndicator.body.indicator.id;
    createdIndicatorIds.push(indicatorB2Id);

    const staleCheck = await adminAgent
      .put('/admin/master-audit/draft')
      .send({
        notes: 'Draft versi dua',
        items: [
          { indicatorId: indicatorA1Id, weight: 3 },
          { indicatorId: indicatorB1Id, weight: 1 },
          { indicatorId: indicatorB2Id, weight: 2 },
        ],
      })
      .expect(200);
    secondVersionId = staleCheck.body.draftVersion.id;
    createdVersionIds.push(secondVersionId);
    expect(secondVersionId).not.toBe(versionOne.id);
    expect(staleCheck.body.draftVersion.versionNumber).toBeGreaterThan(
      versionOne.versionNumber,
    );
    expect(staleCheck.body.draftVersion.totalWeight).toBe(6);

    const followUpIndicator = await adminAgent
      .post(`/admin/master-audit/zones/${zoneBId}/indicators`)
      .send({ name: `Indikator Susulan ${runId}`, sortOrder: 3 })
      .expect(201);
    const indicatorB3Id: string = followUpIndicator.body.indicator.id;
    createdIndicatorIds.push(indicatorB3Id);

    const stalePublish = await adminAgent
      .post('/admin/master-audit/draft/publish')
      .expect(409);
    expect(stalePublish.body.code).toBe('CHECKLIST_DRAFT_STALE');
    expect(stalePublish.body.fieldErrors.items).toBeDefined();

    const stillActive = await adminAgent.get('/admin/master-audit').expect(200);
    expect(stillActive.body.activeVersion.id).toBe(versionOne.id);

    const secondDraft = await adminAgent
      .put('/admin/master-audit/draft')
      .send({
        notes: 'Draft versi dua lengkap',
        items: [
          { indicatorId: indicatorA1Id, weight: 3 },
          { indicatorId: indicatorB1Id, weight: 1 },
          { indicatorId: indicatorB2Id, weight: 2 },
          { indicatorId: indicatorB3Id, weight: 1 },
        ],
      })
      .expect(200);
    expect(secondDraft.body.draftVersion.id).toBe(secondVersionId);
    expect(secondDraft.body.draftVersion.totalWeight).toBe(7);

    const publishedTwo = await adminAgent
      .post('/admin/master-audit/draft/publish')
      .expect(201);
    const versionTwo: TemplateVersionBody = publishedTwo.body.templateVersion;
    expect(versionTwo.id).toBe(secondVersionId);
    expect(versionTwo).toMatchObject({
      status: 'active',
      itemCount: 4,
      totalWeight: 7,
      notes: 'Draft versi dua lengkap',
    });
    expect(itemFor(versionTwo, indicatorA1Id)).toMatchObject({
      zoneName: renamedZoneName,
      indicatorName: renamedIndicatorName,
      zoneSortOrder: 1,
      indicatorSortOrder: 2,
      weight: 3,
    });
    expect(itemFor(versionTwo, indicatorA2Id)).toBeUndefined();
    expect(itemFor(versionTwo, indicatorB3Id)).toMatchObject({
      indicatorName: `Indikator Susulan ${runId}`,
      weight: 1,
    });

    const auditorViewTwo = await auditorAgent
      .get('/auditor/master-audit')
      .expect(200);
    expect(auditorViewTwo.body.template.id).toBe(versionTwo.id);
    expect(auditorViewTwo.body.template.totalWeight).toBe(7);

    const oldVersion = await prisma.checklistTemplateVersion.findUniqueOrThrow({
      where: { id: versionOne.id },
      include: { weights: true },
    });
    expect(oldVersion.status).toBe('archived');
    expect(oldVersion.weights).toHaveLength(3);
    const oldA1 = oldVersion.weights.find(
      (row) => row.indicatorId === indicatorA1Id,
    );
    expect(oldA1).toMatchObject({
      zoneName: `Zona Parkir ${runId}`,
      indicatorName: `Jalur masuk ${runId}`,
      zoneSortOrder: 1,
      indicatorSortOrder: 0,
    });
    expect(Number(oldA1?.weight)).toBe(2.5);
    const oldA2 = oldVersion.weights.find(
      (row) => row.indicatorId === indicatorA2Id,
    );
    expect(oldA2?.indicatorName).toBe(`Ramp ${runId}`);
    expect(Number(oldA2?.weight)).toBe(1);

    const historyOverview = await adminAgent
      .get('/admin/master-audit')
      .expect(200);
    const versionOneSummary = historyOverview.body.versions.find(
      (item: { id: string }) => item.id === versionOne.id,
    );
    expect(versionOneSummary).toMatchObject({
      status: 'archived',
      itemCount: 3,
      totalWeight: 4,
    });
    expect(historyOverview.body.activeVersion.id).toBe(versionTwo.id);
    expect(historyOverview.body.draftVersion).toBeNull();
  });
});
