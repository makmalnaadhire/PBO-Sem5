import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.util.js';
import { slugifyInstitutionName } from '../src/institutions/institution-slug.util.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Admin institutions (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminAgent: request.Agent;
  let userAgent: request.Agent;
  let auditorAgent: request.Agent;
  let adminId: string;
  const createdUserIds: string[] = [];
  const createdInstitutionIds: string[] = [];
  const runId = randomUUID();

  const uniqueEmail = (prefix: string) =>
    `e2e-inst-${prefix}-${randomUUID()}@edutrax.test`;

  const validPayload = (overrides: Record<string, unknown> = {}) => ({
    name: `Institusi E2E ${runId} Utama`,
    address: 'Jl. Pengujian No. 10',
    city: 'Balikpapan',
    description:
      'Institusi dan fasilitas publik untuk pengujian pengelolaan master di Kota Balikpapan.',
    ...overrides,
  });

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);

    const adminEmail = uniqueEmail('admin');
    const adminPassword = 'AdminInst123!';
    const admin = await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: await hashPassword(adminPassword),
        fullName: 'Admin Institusi E2E',
        role: 'admin',
        status: 'active',
      },
    });
    adminId = admin.id;
    createdUserIds.push(admin.id);

    const userEmail = uniqueEmail('user');
    const userPassword = 'UserInst123!';
    const user = await prisma.user.create({
      data: {
        email: userEmail,
        passwordHash: await hashPassword(userPassword),
        fullName: 'Pengguna Institusi E2E',
        role: 'user',
        status: 'active',
      },
    });
    createdUserIds.push(user.id);

    const auditorEmail = uniqueEmail('auditor');
    const auditorPassword = 'AuditorInst123!';
    const auditor = await prisma.user.create({
      data: {
        email: auditorEmail,
        passwordHash: await hashPassword(auditorPassword),
        fullName: 'Auditor Institusi E2E',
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

    adminAgent = request.agent(app.getHttpServer());
    await adminAgent
      .post('/auth/login')
      .send({ email: adminEmail, password: adminPassword })
      .expect(200);
    userAgent = request.agent(app.getHttpServer());
    await userAgent
      .post('/auth/login')
      .send({ email: userEmail, password: userPassword })
      .expect(200);
    auditorAgent = request.agent(app.getHttpServer());
    await auditorAgent
      .post('/auth/login')
      .send({ email: auditorEmail, password: auditorPassword })
      .expect(200);
  });

  afterAll(async () => {
    if (!prisma) {
      await app?.close();
      return;
    }

    const relatedEntityIds = [...createdInstitutionIds, ...createdUserIds];
    await prisma.auditLog.deleteMany({
      where: {
        OR: [
          { actorId: { in: createdUserIds } },
          { entityId: { in: relatedEntityIds } },
        ],
      },
    });
    await prisma.session.deleteMany({
      where: { userId: { in: createdUserIds } },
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

  it('menolak non-admin dan request tanpa sesi (AC-INST-03)', async () => {
    await request(app.getHttpServer()).get('/admin/institutions').expect(401);

    for (const agent of [userAgent, auditorAgent]) {
      const list = await agent.get('/admin/institutions').expect(403);
      expect(list.body.code).toBe('FORBIDDEN_ROLE');

      await agent
        .post('/admin/institutions')
        .send(validPayload({ name: `Ditolak ${randomUUID()}` }))
        .expect(403);

      const fakeId = '00000000-0000-4000-8000-000000000000';
      await agent
        .patch(`/admin/institutions/${fakeId}`)
        .send({ isActive: false })
        .expect(403);
    }
  });

  it('membuat institusi aktif dengan slug otomatis dan menampilkannya di opsi publik (AC-INST-01)', async () => {
    const name = `Institusi E2E ${runId} Utama`;
    const response = await adminAgent
      .post('/admin/institutions')
      .send(validPayload({ name }))
      .expect(201);

    const institution = response.body.institution;
    createdInstitutionIds.push(institution.id);

    expect(institution).toMatchObject({
      name,
      slug: slugifyInstitutionName(name),
      address: 'Jl. Pengujian No. 10',
      city: 'Balikpapan',
      description:
        'Institusi dan fasilitas publik untuk pengujian pengelolaan master di Kota Balikpapan.',
      isActive: true,
    });
    expect(institution.id).toBeTruthy();

    const options = await request(app.getHttpServer())
      .get('/institutions/active-options')
      .expect(200);
    expect(
      options.body.institutions.some(
        (item: { id: string }) => item.id === institution.id,
      ),
    ).toBe(true);

    const audit = await prisma.auditLog.findFirst({
      where: {
        actorId: adminId,
        action: 'institution.created',
        entityId: institution.id,
      },
    });
    expect(audit).not.toBeNull();
  });

  it('menolak field wajib kosong, slug duplikat, dan nama duplikat tanpa menyimpan data parsial (AC-INST-02)', async () => {
    const invalid = await adminAgent
      .post('/admin/institutions')
      .send({ name: '', address: '', city: '', description: '' })
      .expect(400);
    expect(invalid.body.code).toBe('VALIDATION_ERROR');
    expect(invalid.body.fieldErrors.name).toBeDefined();
    expect(invalid.body.fieldErrors.address).toBeDefined();
    expect(invalid.body.fieldErrors.city).toBeDefined();
    expect(invalid.body.fieldErrors.description).toBeDefined();

    const invalidSlug = await adminAgent
      .post('/admin/institutions')
      .send(
        validPayload({
          name: `Institusi Slug Salah ${randomUUID()}`,
          slug: 'Slug Tidak Valid!',
        }),
      )
      .expect(400);
    expect(invalidSlug.body.fieldErrors.slug).toBeDefined();

    const outsideCityName = `Institusi Luar Kota ${randomUUID()}`;
    const outsideCity = await adminAgent
      .post('/admin/institutions')
      .send(validPayload({ name: outsideCityName, city: 'Jakarta' }))
      .expect(400);
    expect(outsideCity.body.code).toBe('VALIDATION_ERROR');
    expect(outsideCity.body.fieldErrors.city).toBeDefined();
    expect(
      await prisma.institution.findFirst({ where: { name: outsideCityName } }),
    ).toBeNull();

    const firstName = `Institusi E2E ${runId} Utama`;
    const first = await prisma.institution.findFirstOrThrow({
      where: { name: firstName },
    });

    const duplicateSlugName = `Institusi Duplikat Slug ${randomUUID()}`;
    const duplicateSlug = await adminAgent
      .post('/admin/institutions')
      .send(validPayload({ name: duplicateSlugName, slug: first.slug }))
      .expect(409);
    expect(duplicateSlug.body.code).toBe('INSTITUTION_SLUG_TAKEN');
    expect(duplicateSlug.body.fieldErrors.slug).toBeDefined();
    expect(
      await prisma.institution.findFirst({ where: { name: duplicateSlugName } }),
    ).toBeNull();

    const duplicateNameSlug = `slug-unik-${randomUUID()}`;
    const duplicateName = await adminAgent
      .post('/admin/institutions')
      .send(
        validPayload({
          name: firstName.toUpperCase(),
          slug: duplicateNameSlug,
        }),
      )
      .expect(409);
    expect(duplicateName.body.code).toBe('INSTITUTION_NAME_TAKEN');
    expect(duplicateName.body.fieldErrors.name).toBeDefined();
    expect(
      await prisma.institution.findUnique({ where: { slug: duplicateNameSlug } }),
    ).toBeNull();
  });

  it('memperbarui institusi, menolak slug duplikat secara atomik, dan menonaktifkan tanpa menghapus data (AC-INST-03)', async () => {
    const firstName = `Institusi E2E ${runId} Utama`;
    const first = await prisma.institution.findFirstOrThrow({
      where: { name: firstName },
    });
    const secondName = `Institusi E2E ${runId} Kedua`;
    const secondSlug = `institusi-e2e-${runId}-kedua`;
    const secondResponse = await adminAgent
      .post('/admin/institutions')
      .send(
        validPayload({
          name: secondName,
          slug: secondSlug,
          city: 'Kota Balikpapan',
        }),
      )
      .expect(201);
    const second = secondResponse.body.institution;
    expect(second.city).toBe('Balikpapan');
    createdInstitutionIds.push(second.id);

    const rejectedCityUpdate = await adminAgent
      .patch(`/admin/institutions/${first.id}`)
      .send({ city: 'Jakarta' })
      .expect(400);
    expect(rejectedCityUpdate.body.code).toBe('VALIDATION_ERROR');
    expect(rejectedCityUpdate.body.fieldErrors.city).toBeDefined();

    const duplicateUpdate = await adminAgent
      .patch(`/admin/institutions/${first.id}`)
      .send({ slug: secondSlug })
      .expect(409);
    expect(duplicateUpdate.body.code).toBe('INSTITUTION_SLUG_TAKEN');
    const unchanged = await prisma.institution.findUniqueOrThrow({
      where: { id: first.id },
    });
    expect(unchanged.slug).toBe(first.slug);

    const updated = await adminAgent
      .patch(`/admin/institutions/${first.id}`)
      .send({
        address: 'Jl. Baru No. 22',
        description: 'Deskripsi institusi yang sudah diperbarui.',
        isActive: false,
        slug: first.slug,
      })
      .expect(200);
    expect(updated.body.institution).toMatchObject({
      address: 'Jl. Baru No. 22',
      city: 'Balikpapan',
      description: 'Deskripsi institusi yang sudah diperbarui.',
      isActive: false,
    });

    const optionsAfterDeactivate = await request(app.getHttpServer())
      .get('/institutions/active-options')
      .expect(200);
    expect(
      optionsAfterDeactivate.body.institutions.some(
        (item: { id: string }) => item.id === first.id,
      ),
    ).toBe(false);
    expect(
      optionsAfterDeactivate.body.institutions.some(
        (item: { id: string }) => item.id === second.id,
      ),
    ).toBe(true);

    const adminList = await adminAgent
      .get('/admin/institutions')
      .expect(200);
    expect(
      adminList.body.institutions.some(
        (item: { id: string; isActive: boolean }) =>
          item.id === first.id && item.isActive === false,
      ),
    ).toBe(true);

    const audit = await prisma.auditLog.findFirst({
      where: {
        actorId: adminId,
        action: 'institution.updated',
        entityId: first.id,
      },
      orderBy: { createdAt: 'desc' },
    });
    expect(audit?.metadata).toMatchObject({ fields: expect.arrayContaining(['isActive']) });

    const reactivated = await adminAgent
      .patch(`/admin/institutions/${first.id}`)
      .send({ isActive: true })
      .expect(200);
    expect(reactivated.body.institution.isActive).toBe(true);
    const optionsAfterReactivate = await request(app.getHttpServer())
      .get('/institutions/active-options')
      .expect(200);
    expect(
      optionsAfterReactivate.body.institutions.some(
        (item: { id: string }) => item.id === first.id,
      ),
    ).toBe(true);

    const renamed = await adminAgent
      .patch(`/admin/institutions/${second.id}`)
      .send({ name: `Institusi E2E ${runId} Kedua Diperbarui` })
      .expect(200);
    expect(renamed.body.institution.slug).toBe(
      slugifyInstitutionName(`Institusi E2E ${runId} Kedua Diperbarui`),
    );

    const emptyUpdate = await adminAgent
      .patch(`/admin/institutions/${first.id}`)
      .send({})
      .expect(400);
    expect(emptyUpdate.body.code).toBe('VALIDATION_ERROR');
    expect(emptyUpdate.body.fieldErrors.form).toBeDefined();
  });

  it('mengembalikan 404 untuk institusi tidak ditemukan dan 400 untuk id tidak valid', async () => {
    const missing = await adminAgent
      .get('/admin/institutions/00000000-0000-4000-8000-000000000000')
      .expect(404);
    expect(missing.body.code).toBe('INSTITUTION_NOT_FOUND');

    await adminAgent.get('/admin/institutions/bukan-uuid').expect(400);
  });
});
