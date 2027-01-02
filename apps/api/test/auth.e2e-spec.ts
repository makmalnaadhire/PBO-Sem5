import { randomUUID } from 'node:crypto';
import { unlink } from 'node:fs/promises';
import path from 'node:path';
import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.util.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const pdfBuffer = Buffer.from(
  '%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n',
);

describe('Auth (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminEmail: string;
  let adminPassword: string;
  let institutionId: string;
  const createdUserIds: string[] = [];
  const runId = randomUUID();

  const uniqueEmail = (prefix: string) =>
    `e2e-${prefix}-${randomUUID()}@edutrax.test`;

  const trackCreated = (body: { user: { id: string } }) => {
    createdUserIds.push(body.user.id);
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);

    adminEmail = `e2e-admin-${runId}@edutrax.test`;
    adminPassword = 'AdminE2e123!';
    const admin = await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: await hashPassword(adminPassword),
        fullName: 'Admin Pengujian',
        role: 'admin',
        status: 'active',
      },
    });
    createdUserIds.push(admin.id);

    const institution = await prisma.institution.create({
      data: {
        name: `Institusi Uji ${runId}`,
        slug: `institusi-uji-${runId}`,
        address: 'Jl. Pengujian No. 1',
        city: 'Bandung',
        description: 'Data uji e2e.',
      },
    });
    institutionId = institution.id;
  });

  afterAll(async () => {
    if (!prisma) {
      await app?.close();
      return;
    }

    const credentials = await prisma.auditorCredential.findMany({
      where: { auditorUserId: { in: createdUserIds } },
      select: { storageKey: true },
    });
    await prisma.auditLog.deleteMany({
      where: {
        OR: [
          { actorId: { in: createdUserIds } },
          { entityId: { in: createdUserIds } },
        ],
      },
    });
    await prisma.session.deleteMany({
      where: { userId: { in: createdUserIds } },
    });
    await prisma.auditorCredential.deleteMany({
      where: { auditorUserId: { in: createdUserIds } },
    });
    await prisma.auditorProfile.deleteMany({
      where: { userId: { in: createdUserIds } },
    });
    await prisma.user.deleteMany({
      where: { id: { in: createdUserIds } },
    });
    if (institutionId) {
      await prisma.institution.deleteMany({ where: { id: institutionId } });
    }
    await Promise.all(
      credentials.map((credential) =>
        unlink(
          path.resolve(process.cwd(), 'storage', credential.storageKey),
        ).catch(() => undefined),
      ),
    );
    await app.close();
  });

  it('mendaftarkan pengguna langsung aktif dan membuat sesi', async () => {
    const email = uniqueEmail('user');
    const agent = request.agent(app.getHttpServer());

    const response = await agent.post('/auth/register').send({
      fullName: 'Pengguna Pengujian',
      email: `  ${email.toUpperCase()}  `,
      password: 'Rahasia123!',
    });

    expect(response.status).toBe(201);
    trackCreated(response.body);
    expect(response.body.user).toMatchObject({
      email,
      fullName: 'Pengguna Pengujian',
      role: 'user',
      status: 'active',
    });
    expect(response.body.auditorProfile).toBeNull();
    expect(response.body.redirectTo).toBe('/laporan-saya');
    expect(response.body.user).not.toHaveProperty('passwordHash');
    expect(String(response.headers['set-cookie'])).toContain(
      'edutrax_session=',
    );
    expect(String(response.headers['set-cookie'])).toContain('HttpOnly');
    expect(String(response.headers['set-cookie'])).toContain('SameSite=Lax');

    const me = await agent.get('/auth/me').expect(200);
    expect(me.body.user.email).toBe(email);
    expect(me.body.auditorProfile).toBeNull();

    const duplicate = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        fullName: 'Pengguna Lain',
        email,
        password: 'Rahasia123!',
      })
      .expect(409);
    expect(duplicate.body.code).toBe('EMAIL_TAKEN');
  });

  it('memvalidasi registrasi pengguna', async () => {
    const invalidEmail = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        fullName: 'Pengguna Pengujian',
        email: 'bukan-email',
        password: 'Rahasia123!',
      })
      .expect(400);
    expect(invalidEmail.body.code).toBe('VALIDATION_ERROR');
    expect(invalidEmail.body.fieldErrors.email).toBeDefined();

    const shortPassword = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        fullName: 'Pengguna Pengujian',
        email: uniqueEmail('short'),
        password: 'pendek',
      })
      .expect(400);
    expect(shortPassword.body.fieldErrors.password).toBeDefined();
  });

  it('mengembalikan pesan generik yang sama untuk kredensial salah', async () => {
    const unknown = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: uniqueEmail('tidak-ada'),
        password: 'Rahasia123!',
      })
      .expect(401);

    const email = uniqueEmail('generic');
    const registered = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        fullName: 'Pengguna Generik',
        email,
        password: 'Rahasia123!',
      })
      .expect(201);
    trackCreated(registered.body);

    const wrongPassword = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password: 'KataSandiSalah!' })
      .expect(401);

    expect(unknown.body).toEqual(wrongPassword.body);
    expect(wrongPassword.body.code).toBe('INVALID_CREDENTIALS');
    expect(wrongPassword.body.message).toBe('Email atau kata sandi salah.');
  });

  it('login admin mengarah ke area admin dan ditolak di API auditor', async () => {
    const agent = request.agent(app.getHttpServer());
    const login = await agent
      .post('/auth/login')
      .send({ email: adminEmail, password: adminPassword })
      .expect(200);
    expect(login.body.user.role).toBe('admin');
    expect(login.body.redirectTo).toBe('/admin');

    await agent.get('/auth/me').expect(200);
    const forbidden = await agent.get('/auditor/me').expect(403);
    expect(forbidden.body.code).toBe('FORBIDDEN_ROLE');
  });

  it('mengembalikan pengguna ke next internal dan menolak next eksternal', async () => {
    const email = uniqueEmail('next');
    const password = 'Rahasia123!';
    const registered = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ fullName: 'Pengguna Next', email, password })
      .expect(201);
    trackCreated(registered.body);

    const internalAgent = request.agent(app.getHttpServer());
    const internal = await internalAgent
      .post('/auth/login')
      .send({
        email,
        password,
        next: '/institusi/contoh?tab=laporan',
      })
      .expect(200);
    expect(internal.body.redirectTo).toBe('/institusi/contoh?tab=laporan');

    const externalAgent = request.agent(app.getHttpServer());
    const external = await externalAgent
      .post('/auth/login')
      .send({
        email,
        password,
        next: 'https://evil.example/phishing',
      })
      .expect(200);
    expect(external.body.redirectTo).toBe('/laporan-saya');

    const doubleSlashAgent = request.agent(app.getHttpServer());
    const doubleSlash = await doubleSlashAgent
      .post('/auth/login')
      .send({ email, password, next: '//evil.example' })
      .expect(200);
    expect(doubleSlash.body.redirectTo).toBe('/laporan-saya');
  });

  it('mendaftarkan auditor pending, menyimpan kredensial privat, dan menolak area auditor', async () => {
    const email = uniqueEmail('auditor');
    const password = 'Rahasia123!';
    const agent = request.agent(app.getHttpServer());

    const response = await agent
      .post('/auth/register/auditor')
      .field('fullName', 'Auditor Pengujian')
      .field('email', email)
      .field('password', password)
      .field('homeInstitutionId', institutionId)
      .attach('credential', pdfBuffer, {
        filename: 'kredensial.pdf',
        contentType: 'application/pdf',
      });

    expect(response.status).toBe(201);
    trackCreated(response.body);
    const userId = response.body.user.id;
    expect(response.body.user).toMatchObject({
      email,
      role: 'auditor',
      status: 'pending',
    });
    expect(response.body.auditorProfile).toMatchObject({
      homeInstitutionId: institutionId,
      homeInstitutionName: expect.stringContaining('Institusi Uji'),
      rejectionReason: null,
    });
    expect(response.body.redirectTo).toBe('/auditor/status');

    const stored = await prisma.auditorCredential.findFirstOrThrow({
      where: { auditorUserId: userId },
    });
    expect(stored).toMatchObject({
      originalName: 'kredensial.pdf',
      mimeType: 'application/pdf',
      sizeBytes: pdfBuffer.length,
    });
    expect(stored.storageKey).toMatch(/^credentials\/.+\.pdf$/);
    expect(
      await prisma.auditLog.findFirst({
        where: { actorId: userId, action: 'auditor.registered' },
      }),
    ).not.toBeNull();

    const profile = await prisma.auditorProfile.findUniqueOrThrow({
      where: { userId },
    });
    expect(profile.homeInstitutionId).toBe(institutionId);

    const activeAuditor = await prisma.user.findFirst({
      where: { email, role: 'auditor', status: 'active' },
    });
    expect(activeAuditor).toBeNull();

    await agent.get('/auth/me').expect(200);
    const forbidden = await agent.get('/auditor/me').expect(403);
    expect(forbidden.body.code).toBe('ACCOUNT_NOT_ACTIVE');

    const loginAgent = request.agent(app.getHttpServer());
    const login = await loginAgent
      .post('/auth/login')
      .send({ email, password })
      .expect(200);
    expect(login.body.redirectTo).toBe('/auditor/status');
  });

  it('menyimpan sampai tiga dokumen kredensial dan menolak yang keempat', async () => {
    const register = (email: string, total: number) => {
      const pending = request(app.getHttpServer())
        .post('/auth/register/auditor')
        .field('fullName', 'Auditor Banyak Dokumen')
        .field('email', email)
        .field('password', 'Rahasia123!');
      for (let index = 1; index <= total; index += 1) {
        pending.attach('credential', pdfBuffer, {
          filename: `dokumen-${index}.pdf`,
          contentType: 'application/pdf',
        });
      }
      return pending;
    };

    const accepted = await register(uniqueEmail('tiga'), 3).expect(201);
    trackCreated(accepted.body);
    const stored = await prisma.auditorCredential.findMany({
      where: { auditorUserId: accepted.body.user.id },
      orderBy: { originalName: 'asc' },
    });
    expect(stored.map((item) => item.originalName)).toEqual([
      'dokumen-1.pdf',
      'dokumen-2.pdf',
      'dokumen-3.pdf',
    ]);

    const rejectedEmail = uniqueEmail('empat');
    const rejected = await register(rejectedEmail, 4).expect(400);
    expect(rejected.body.fieldErrors.credential).toBeDefined();
    expect(
      await prisma.user.findUnique({ where: { email: rejectedEmail } }),
    ).toBeNull();
  });

  it('menolak auditor rejected dari area auditor dan menampilkan alasannya', async () => {
    const email = uniqueEmail('rejected');
    const password = 'Rahasia123!';
    const agent = request.agent(app.getHttpServer());
    const registered = await agent
      .post('/auth/register/auditor')
      .field('fullName', 'Auditor Ditolak')
      .field('email', email)
      .field('password', password)
      .attach('credential', pdfBuffer, {
        filename: 'kredensial.pdf',
        contentType: 'application/pdf',
      })
      .expect(201);
    trackCreated(registered.body);

    const userId = registered.body.user.id;
    await prisma.user.update({
      where: { id: userId },
      data: { status: 'rejected' },
    });
    await prisma.auditorProfile.update({
      where: { userId },
      data: {
        rejectionReason: 'Dokumen kredensial tidak terbaca.',
        verifiedAt: new Date(),
      },
    });

    const loginAgent = request.agent(app.getHttpServer());
    const login = await loginAgent
      .post('/auth/login')
      .send({ email, password })
      .expect(200);
    expect(login.body.redirectTo).toBe('/auditor/status');
    expect(login.body.auditorProfile.rejectionReason).toBe(
      'Dokumen kredensial tidak terbaca.',
    );

    const forbidden = await loginAgent.get('/auditor/me').expect(403);
    expect(forbidden.body.code).toBe('ACCOUNT_NOT_ACTIVE');
  });

  it('mengizinkan auditor active mengakses area auditor', async () => {
    const email = uniqueEmail('active');
    const password = 'Rahasia123!';
    const agent = request.agent(app.getHttpServer());
    const registered = await agent
      .post('/auth/register/auditor')
      .field('fullName', 'Auditor Aktif')
      .field('email', email)
      .field('password', password)
      .attach('credential', pdfBuffer, {
        filename: 'kredensial.pdf',
        contentType: 'application/pdf',
      })
      .expect(201);
    trackCreated(registered.body);

    const userId = registered.body.user.id;
    await prisma.user.update({
      where: { id: userId },
      data: { status: 'active' },
    });
    await prisma.auditorProfile.update({
      where: { userId },
      data: { verifiedAt: new Date(), rejectionReason: null },
    });

    const loginAgent = request.agent(app.getHttpServer());
    const login = await loginAgent
      .post('/auth/login')
      .send({ email, password })
      .expect(200);
    expect(login.body.redirectTo).toBe('/auditor');

    const me = await loginAgent.get('/auditor/me').expect(200);
    expect(me.body.user).toMatchObject({
      email,
      role: 'auditor',
      status: 'active',
    });
  });

  it('memvalidasi kredensial auditor yang hilang atau salah format', async () => {
    const missing = await request(app.getHttpServer())
      .post('/auth/register/auditor')
      .field('fullName', 'Auditor Tanpa File')
      .field('email', uniqueEmail('nofile'))
      .field('password', 'Rahasia123!')
      .expect(400);
    expect(missing.body.code).toBe('CREDENTIAL_REQUIRED');

    const wrongType = await request(app.getHttpServer())
      .post('/auth/register/auditor')
      .field('fullName', 'Auditor File Salah')
      .field('email', uniqueEmail('badfile'))
      .field('password', 'Rahasia123!')
      .attach('credential', Buffer.from('bukan dokumen'), {
        filename: 'kredensial.txt',
        contentType: 'text/plain',
      })
      .expect(400);
    expect(wrongType.body.code).toBe('CREDENTIAL_TYPE_INVALID');
    expect(wrongType.body.fieldErrors.credential).toBeDefined();
  });

  it('menghapus sesi saat logout dan cookie lama tidak berlaku', async () => {
    const email = uniqueEmail('logout');
    const agent = request.agent(app.getHttpServer());
    const registered = await agent
      .post('/auth/register')
      .send({
        fullName: 'Pengguna Logout',
        email,
        password: 'Rahasia123!',
      })
      .expect(201);
    trackCreated(registered.body);
    const oldCookie = String(registered.headers['set-cookie']).split(';')[0];

    await agent.get('/auth/me').expect(200);
    await agent.post('/auth/logout').expect(200, { ok: true });
    await agent.get('/auth/me').expect(401);
    await request(app.getHttpServer())
      .get('/auth/me')
      .set('Cookie', oldCookie)
      .expect(401);

    const sessionCount = await prisma.session.count({
      where: { userId: registered.body.user.id },
    });
    expect(sessionCount).toBe(0);
  });

  it('tetap berhasil untuk logout bersamaan dan hanya mencatat satu audit logout', async () => {
    const email = uniqueEmail('logout-race');
    const password = 'Rahasia123!';
    const registered = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ fullName: 'Pengguna Logout Bersamaan', email, password })
      .expect(201);
    trackCreated(registered.body);
    const cookie = String(registered.headers['set-cookie']).split(';')[0];

    const responses = await Promise.all([
      request(app.getHttpServer())
        .post('/auth/logout')
        .set('Cookie', cookie),
      request(app.getHttpServer())
        .post('/auth/logout')
        .set('Cookie', cookie),
    ]);
    expect(responses.map((response) => response.status)).toEqual([200, 200]);

    const sessions = await prisma.session.count({
      where: { userId: registered.body.user.id },
    });
    expect(sessions).toBe(0);
    const logoutLogs = await prisma.auditLog.count({
      where: {
        actorId: registered.body.user.id,
        action: 'auth.logout',
      },
    });
    expect(logoutLogs).toBe(1);
  });

  it('menolak kredensial terlalu besar dan institusi asal yang tidak ada', async () => {
    const oversize = await request(app.getHttpServer())
      .post('/auth/register/auditor')
      .field('fullName', 'Auditor Berkas Besar')
      .field('email', uniqueEmail('oversize'))
      .field('password', 'Rahasia123!')
      .attach('credential', Buffer.alloc(5 * 1024 * 1024 + 1), {
        filename: 'besar.pdf',
        contentType: 'application/pdf',
      });
    expect([400, 413]).toContain(oversize.status);

    const invalidInstitution = await request(app.getHttpServer())
      .post('/auth/register/auditor')
      .field('fullName', 'Auditor Institusi Salah')
      .field('email', uniqueEmail('badinst'))
      .field('password', 'Rahasia123!')
      .field('homeInstitutionId', '00000000-0000-4000-8000-000000000000')
      .attach('credential', pdfBuffer, {
        filename: 'kredensial.pdf',
        contentType: 'application/pdf',
      })
      .expect(400);
    expect(invalidInstitution.body.code).toBe('INVALID_INSTITUTION');
    expect(invalidInstitution.body.fieldErrors.homeInstitutionId).toBeDefined();
  });

  it('memblokir mutasi dari origin asing', async () => {
    const blocked = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Origin', 'http://evil.example')
      .send({ email: uniqueEmail('csrf'), password: 'Rahasia123!' })
      .expect(403);
    expect(blocked.body.code).toBe('CSRF_ORIGIN_BLOCKED');
  });
});
