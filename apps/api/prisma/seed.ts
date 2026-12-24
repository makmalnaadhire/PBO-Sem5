import 'dotenv/config';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { PrismaPg } from '@prisma/adapter-pg';
import { hashPassword } from '../src/auth/password.util.js';
import { PrismaClient } from '../src/generated/prisma/client.js';

type SeedRole = 'admin' | 'user' | 'auditor';

interface SeedAccount {
  fullName: string;
  email: string;
  password: string;
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL belum diatur.');
}

const DEFAULT_NAMES: Record<SeedRole, string> = {
  admin: 'Admin EduTrax',
  user: 'Pengguna Demo',
  auditor: 'Auditor Demo',
};

const MASTER_AUDIT_ZONES = [
  {
    name: 'Parkir dan jalur',
    sortOrder: 10,
    indicators: [
      {
        name: 'Parkir disabilitas',
        description:
          'Lebar minimal 370 cm (tunggal) atau 620 cm (ganda), paling jauh 60 m dari pintu masuk.',
        sortOrder: 10,
        stage: 1,
        weight: 8,
        isCritical: false,
      },
      {
        name: 'Jalur ke gedung',
        description:
          'Lebar minimal 150 cm, sambungan permukaan maksimal 1,25 cm, ada jalur pemandu, tidak terhalang.',
        sortOrder: 20,
        stage: 1,
        weight: 12,
        isCritical: false,
      },
    ],
  },
  {
    name: 'Pintu masuk',
    sortOrder: 20,
    indicators: [
      {
        name: 'Ramp atau akses tanpa tangga',
        description:
          'Kelandaian luar maksimal 1:12, lebar minimal 95 cm, pegangan di dua sisi setinggi 65 dan 80 cm. Tanpa beda tinggi lantai = 100.',
        sortOrder: 10,
        stage: 2,
        weight: 20,
        isCritical: true,
      },
      {
        name: 'Pintu masuk utama',
        description:
          'Lebar bukaan minimal 90 cm, gagang maksimal 110 cm dari lantai.',
        sortOrder: 20,
        stage: 2,
        weight: 15,
        isCritical: true,
      },
    ],
  },
  {
    name: 'Sirkulasi dalam',
    sortOrder: 30,
    indicators: [
      {
        name: 'Koridor',
        description:
          'Lebar minimal 92 cm untuk satu kursi roda, 184 cm untuk dua, tidak terhalang.',
        sortOrder: 10,
        stage: 3,
        weight: 8,
        isCritical: false,
      },
      {
        name: 'Pintu ruangan',
        description: 'Lebar bukaan minimal 80 cm.',
        sortOrder: 20,
        stage: 3,
        weight: 7,
        isCritical: false,
      },
      {
        name: 'Akses antarlantai',
        description:
          'Lift (ruang minimal 120 x 230 cm, pintu minimal 110 cm, tombol braille) atau ramp dalam maksimal 1:10. Gedung satu lantai = 100.',
        sortOrder: 30,
        stage: 3,
        weight: 10,
        isCritical: false,
      },
    ],
  },
  {
    name: 'Toilet dan informasi',
    sortOrder: 40,
    indicators: [
      {
        name: 'Toilet disabilitas',
        description:
          'Ruang minimal 152,5 x 227,5 cm, pintu minimal 90 cm membuka ke luar, ada pegangan dan tombol darurat.',
        sortOrder: 10,
        stage: 4,
        weight: 15,
        isCritical: false,
      },
      {
        name: 'Rambu dan informasi',
        description:
          'Rambu mudah dibaca, ada penunjuk ke fasilitas disabilitas, ada braille.',
        sortOrder: 20,
        stage: 4,
        weight: 5,
        isCritical: false,
      },
    ],
  },
] as const;

function readAccount(role: SeedRole, required: boolean): SeedAccount | null {
  const prefix = `SEED_${role.toUpperCase()}`;
  const email = process.env[`${prefix}_EMAIL`]?.trim().toLowerCase();
  const password = process.env[`${prefix}_PASSWORD`];
  const fullName =
    process.env[`${prefix}_NAME`]?.trim() || DEFAULT_NAMES[role];

  if (!email || !password) {
    if (required) {
      throw new Error(
        `${prefix}_EMAIL dan ${prefix}_PASSWORD wajib diisi.`,
      );
    }
    return null;
  }
  if (password.length < 8) {
    throw new Error(`${prefix}_PASSWORD minimal 8 karakter.`);
  }

  return { fullName, email, password };
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

async function upsertAccount(
  account: SeedAccount,
  role: SeedRole,
  status: 'active',
) {
  const passwordHash = await hashPassword(account.password);
  return prisma.user.upsert({
    where: { email: account.email },
    create: {
      email: account.email,
      passwordHash,
      fullName: account.fullName,
      role,
      status,
    },
    update: {
      passwordHash,
      fullName: account.fullName,
      role,
      status,
    },
  });
}

interface SeedTemplateRow {
  indicatorId: string;
  zoneName: string;
  zoneDescription: string | null;
  zoneSortOrder: number;
  indicatorName: string;
  indicatorDescription: string | null;
  indicatorSortOrder: number;
  indicatorCritical: boolean;
  stage: number;
  weight: number;
}

function sameTemplateRows(
  existing: SeedTemplateRow[],
  desired: SeedTemplateRow[],
): boolean {
  if (existing.length !== desired.length) {
    return false;
  }
  const existingByIndicator = new Map(
    existing.map((row) => [row.indicatorId, row]),
  );
  return desired.every((row) => {
    const current = existingByIndicator.get(row.indicatorId);
    return (
      current !== undefined &&
      current.zoneName === row.zoneName &&
      current.zoneDescription === row.zoneDescription &&
      current.zoneSortOrder === row.zoneSortOrder &&
      current.indicatorName === row.indicatorName &&
      current.indicatorDescription === row.indicatorDescription &&
      current.indicatorSortOrder === row.indicatorSortOrder &&
      current.indicatorCritical === row.indicatorCritical &&
      current.stage === row.stage &&
      current.weight === row.weight
    );
  });
}

async function ensureMasterAudit(createdBy: string): Promise<void> {
  const desired: SeedTemplateRow[] = [];

  for (const zoneDefinition of MASTER_AUDIT_ZONES) {
    let zone = await prisma.zone.findFirst({
      where: { name: { equals: zoneDefinition.name, mode: 'insensitive' } },
    });
    if (zone) {
      zone = await prisma.zone.update({
        where: { id: zone.id },
        data: { sortOrder: zoneDefinition.sortOrder, isActive: true },
      });
    } else {
      zone = await prisma.zone.create({
        data: {
          name: zoneDefinition.name,
          sortOrder: zoneDefinition.sortOrder,
          isActive: true,
        },
      });
    }

    for (const indicatorDefinition of zoneDefinition.indicators) {
      let indicator = await prisma.indicator.findFirst({
        where: {
          zoneId: zone.id,
          name: { equals: indicatorDefinition.name, mode: 'insensitive' },
        },
      });
      if (indicator) {
        indicator = await prisma.indicator.update({
          where: { id: indicator.id },
          data: {
            description: indicatorDefinition.description,
            sortOrder: indicatorDefinition.sortOrder,
            isActive: true,
            isCritical: indicatorDefinition.isCritical,
          },
        });
      } else {
        indicator = await prisma.indicator.create({
          data: {
            zoneId: zone.id,
            name: indicatorDefinition.name,
            description: indicatorDefinition.description,
            sortOrder: indicatorDefinition.sortOrder,
            isActive: true,
            isCritical: indicatorDefinition.isCritical,
          },
        });
      }

      desired.push({
        indicatorId: indicator.id,
        zoneName: zone.name,
        zoneDescription: zone.description,
        zoneSortOrder: zone.sortOrder,
        indicatorName: indicator.name,
        indicatorDescription: indicator.description,
        indicatorSortOrder: indicator.sortOrder,
        indicatorCritical: indicator.isCritical,
        stage: indicatorDefinition.stage,
        weight: indicatorDefinition.weight,
      });
    }
  }

  const active = await prisma.checklistTemplateVersion.findFirst({
    where: { status: 'active' },
    include: { weights: true },
    orderBy: { versionNumber: 'desc' },
  });
  const existingRows: SeedTemplateRow[] | null = active
    ? active.weights.map((row) => ({
        indicatorId: row.indicatorId,
        zoneName: row.zoneName,
        zoneDescription: row.zoneDescription,
        zoneSortOrder: row.zoneSortOrder,
        indicatorName: row.indicatorName,
        indicatorDescription: row.indicatorDescription,
        indicatorSortOrder: row.indicatorSortOrder,
        indicatorCritical: row.indicatorCritical,
        stage: row.stage,
        weight: Number(row.weight),
      }))
    : null;

  if (active && existingRows && sameTemplateRows(existingRows, desired)) {
    console.log(
      `Master audit siap: template v${active.versionNumber} sudah sesuai (${desired.length} indikator).`,
    );
    return;
  }

  const created = await prisma.$transaction(async (tx) => {
    await tx.checklistTemplateVersion.updateMany({
      where: { status: 'active' },
      data: { status: 'archived' },
    });
    const latest = await tx.checklistTemplateVersion.aggregate({
      _max: { versionNumber: true },
    });
    const versionNumber = (latest._max.versionNumber ?? 0) + 1;
    return tx.checklistTemplateVersion.create({
      data: {
        versionNumber,
        status: 'active',
        createdBy,
        notes:
          'Indikator resmi EduTrax berdasarkan Permen PUPR 14/PRT/M/2017. Bobot, skala, dan syarat kritis merupakan keputusan tim. Total bobot 100.',
        activatedAt: new Date(),
        weights: { create: desired },
      },
      include: { weights: true },
    });
  });
  console.log(
    `Master audit siap: template v${created.versionNumber} diterbitkan (${created.weights.length} indikator).`,
  );
}

async function ensureAuditorCredential(auditorUserId: string): Promise<void> {
  const existing = await prisma.auditorCredential.findFirst({
    where: { auditorUserId },
    select: { id: true },
  });
  if (existing) {
    return;
  }

  const demoPdf = Buffer.from(
    '%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n',
  );
  const storageKey = `credentials/seed-auditor-${auditorUserId}.pdf`;
  const storageDir = path.resolve(process.env.STORAGE_DIR ?? 'storage');
  const filePath = path.join(storageDir, storageKey);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, demoPdf);
  await prisma.auditorCredential.create({
    data: {
      auditorUserId,
      storageKey,
      originalName: 'kredensial-demo.pdf',
      mimeType: 'application/pdf',
      sizeBytes: demoPdf.length,
    },
  });
}

try {
  const adminAccount = readAccount('admin', true);
  if (!adminAccount) {
    throw new Error('Akun admin seed wajib dikonfigurasi.');
  }
  const admin = await upsertAccount(adminAccount, 'admin', 'active');
  console.log(`Akun seed siap: ${admin.email} (admin)`);
  await ensureMasterAudit(admin.id);

  const userAccount = readAccount('user', false);
  if (userAccount) {
    const user = await upsertAccount(userAccount, 'user', 'active');
    console.log(`Akun seed siap: ${user.email} (user)`);
  }

  const auditorAccount = readAccount('auditor', false);
  if (auditorAccount) {
    const auditor = await upsertAccount(auditorAccount, 'auditor', 'active');
    await prisma.auditorProfile.upsert({
      where: { userId: auditor.id },
      create: {
        userId: auditor.id,
        verifiedBy: admin.id,
        verifiedAt: new Date(),
        rejectionReason: null,
      },
      update: {
        verifiedBy: admin.id,
        verifiedAt: new Date(),
        rejectionReason: null,
        homeInstitutionId: null,
      },
    });
    await ensureAuditorCredential(auditor.id);
    console.log(`Akun seed siap: ${auditor.email} (auditor active)`);
  }
} finally {
  await prisma.$disconnect();
}
