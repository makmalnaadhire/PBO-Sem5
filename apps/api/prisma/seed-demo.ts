import 'dotenv/config';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { deflateSync } from 'node:zlib';
import { PrismaPg } from '@prisma/adapter-pg';
import { hashPassword } from '../src/auth/password.util.js';
import {
  buildScoreCapReason,
  calculateFinalScore,
  type CalculatedScore,
} from '../src/audits/scoring.util.js';
import { PrismaClient, type Prisma } from '../src/generated/prisma/client.js';
import type { ReportStatus } from '../src/generated/prisma/enums.js';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL belum diatur.');
}

const storageDir = path.resolve(process.env.STORAGE_DIR ?? 'storage');
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const BASE_TIME = new Date(Date.UTC(2026, 10, 20, 0, 0, 0, 0));
const WITA_DAY_START_MINUTES = 8 * 60;
const WITA_DAY_END_MINUTES = 17 * 60;
let demoDayOffset = 0;
let demoMinuteOfDay = WITA_DAY_START_MINUTES;
const DEFAULT_AUDITOR_PASSWORD = 'AuditorLokal123!';
const MEASUREMENT_ORDER = [
  'Parkir disabilitas',
  'Jalur ke gedung',
  'Ramp atau akses tanpa tangga',
  'Pintu masuk utama',
  'Koridor',
  'Pintu ruangan',
  'Akses antarlantai',
  'Toilet disabilitas',
  'Rambu dan informasi',
] as const;

interface DemoInstitution {
  key: string;
  slug: string;
  name: string;
  address: string;
  description: string;
}

const DEMO_INSTITUTIONS: DemoInstitution[] = [
  {
    key: 'perpustakaan',
    slug: 'perpustakaan-contoh-teluk',
    name: 'Perpustakaan Contoh Teluk',
    address: 'Jl. Contoh Teluk No. 12',
    description:
      'Data contoh: perpustakaan fiktif di kawasan Teluk Balikpapan untuk uji direktori, skor, dan laporan komunitas.',
  },
  {
    key: 'puskesmas',
    slug: 'puskesmas-contoh-manggar',
    name: 'Puskesmas Contoh Manggar',
    address: 'Jl. Contoh Manggar No. 8',
    description:
      'Data contoh: puskesmas fiktif di kawasan Manggar dengan layanan rawat jalan dan ruang tunggu publik.',
  },
  {
    key: 'kantor',
    slug: 'kantor-layanan-contoh-sepinggan',
    name: 'Kantor Layanan Contoh Sepinggan',
    address: 'Jl. Contoh Sepinggan No. 21',
    description:
      'Data contoh: kantor pelayanan fiktif di kawasan Sepinggan untuk uji alur audit dan pemeriksaan aksesibilitas.',
  },
  {
    key: 'gedung',
    slug: 'gedung-serbaguna-contoh-klandasan',
    name: 'Gedung Serbaguna Contoh Klandasan',
    address: 'Jl. Contoh Klandasan No. 5',
    description:
      'Data contoh: gedung serbaguna fiktif di kawasan Klandasan dengan ruang pertemuan dan toilet publik.',
  },
  {
    key: 'taman',
    slug: 'taman-baca-contoh-damai',
    name: 'Taman Baca Contoh Damai',
    address: 'Jl. Contoh Damai No. 3',
    description:
      'Data contoh: taman baca fiktif di kawasan Damai yang belum memiliki skor terbit dan sedang menunggu keputusan monitor.',
  },
];

const FINDINGS: Record<string, Partial<Record<number, string>>> = {
  'Parkir disabilitas': {
    0: 'Data contoh: tidak tersedia petak parkir disabilitas di area gedung.',
    30: 'Data contoh: petak parkir ada, tetapi petugas harus membuka palang secara manual dan memandu pengguna.',
    60: 'Data contoh: lebar petak 380 cm dan tersedia, tetapi jarak ke pintu masuk 70 m (melebihi 60 m).',
    100: 'Data contoh: lebar petak 380 cm, jarak 42 m dari pintu masuk, dan tersedia satu petak khusus.',
  },
  'Jalur ke gedung': {
    0: 'Data contoh: jalur menuju gedung tidak tersedia dan penuh penghalang.',
    30: 'Data contoh: jalur ada, tetapi butuh bantuan orang lain karena permukaan tidak rata dan terhalang.',
    60: 'Data contoh: lebar jalur 165 cm, tetapi sambungan permukaan 2,5 cm dan sebagian jalur terhalang pot.',
    100: 'Data contoh: lebar jalur 165 cm, sambungan permukaan 1 cm, jalur pemandu tersedia, dan tidak terhalang.',
  },
  'Ramp atau akses tanpa tangga': {
    0: 'Data contoh: tidak ada ramp; terdapat beda tinggi lantai 45 cm dari jalur masuk.',
    30: 'Data contoh: ramp ada, tetapi kelandaian 1:8 dan pengguna membutuhkan bantuan orang lain.',
    60: 'Data contoh: ramp tersedia, tetapi lebar 88 cm (kurang dari 95 cm); pegangan dua sisi tersedia.',
    100: 'Data contoh: kelandaian 1:14, lebar 110 cm, pegangan dua sisi setinggi 65/80 cm, dan tanpa beda tinggi lantai.',
  },
  'Pintu masuk utama': {
    0: 'Data contoh: pintu masuk utama tidak dapat digunakan pengguna kursi roda.',
    30: 'Data contoh: pintu ada, tetapi daun pintu berat dan butuh bantuan orang lain untuk membuka.',
    60: 'Data contoh: lebar bukaan 100 cm, tetapi gagang 120 cm dari lantai (melebihi 110 cm).',
    100: 'Data contoh: lebar bukaan 100 cm dan gagang 100 cm dari lantai.',
  },
  Koridor: {
    0: 'Data contoh: koridor tidak dapat dilewati pengguna kursi roda.',
    30: 'Data contoh: koridor ada, tetapi butuh bantuan orang lain karena terhalang tumpukan barang.',
    60: 'Data contoh: lebar 88 cm untuk satu kursi roda (kurang dari 92 cm); ada pot di tepi koridor.',
    100: 'Data contoh: lebar koridor 195 cm dan bebas hambatan untuk dua kursi roda.',
  },
  'Pintu ruangan': {
    0: 'Data contoh: tidak ada pintu ruangan yang dapat diakses pengguna kursi roda.',
    30: 'Data contoh: pintu ruangan ada, tetapi butuh bantuan orang lain untuk membuka dan melewati ambang.',
    60: 'Data contoh: lebar bukaan pintu 75 cm (kurang dari 80 cm).',
    100: 'Data contoh: lebar bukaan pintu 90 cm tanpa ambang tinggi.',
  },
  'Akses antarlantai': {
    0: 'Data contoh: tidak ada lift maupun ramp dalam untuk akses antarlantai.',
    30: 'Data contoh: akses antarlantai ada, tetapi butuh bantuan petugas untuk mengoperasikan lift.',
    60: 'Data contoh: lift tersedia, tetapi pintu lift 95 cm (kurang dari 110 cm) dan tombol braille belum ada.',
    100: 'Data contoh: gedung satu lantai; tidak ada beda tinggi antarlantai.',
  },
  'Toilet disabilitas': {
    0: 'Data contoh: toilet disabilitas tidak tersedia.',
    30: 'Data contoh: toilet tersedia, tetapi butuh bantuan petugas; pegangan dan tombol darurat tidak tersedia.',
    60: 'Data contoh: ruang 160 x 230 cm, tetapi pintu 85 cm dan tombol darurat tidak tersedia.',
    100: 'Data contoh: ruang 160 x 230 cm, pintu 95 cm membuka ke luar, pegangan dan tombol darurat tersedia.',
  },
  'Rambu dan informasi': {
    0: 'Data contoh: tidak ada rambu atau penunjuk fasilitas disabilitas.',
    30: 'Data contoh: rambu tersedia, tetapi butuh bantuan petugas untuk menemukan fasilitas; braille belum ada.',
    60: 'Data contoh: rambu mudah dibaca, tetapi penunjuk fasilitas disabilitas belum ada.',
    100: 'Data contoh: rambu mudah dibaca, penunjuk fasilitas disabilitas dan braille tersedia.',
  },
};

interface DemoAuditDefinition {
  lead: 'demo' | 'affiliated';
  monitor?: 'monitor';
  monitorRequired?: boolean;
  started: boolean;
  stages: number[];
  values?: number[];
}

interface DemoReportDefinition {
  key: string;
  institutionKey: string;
  status: ReportStatus;
  description: string;
  locationDetail: string;
  upvoteCount: number;
  rejectionReason?: string;
  audit?: DemoAuditDefinition;
}

const DEMO_REPORTS: DemoReportDefinition[] = [
  {
    key: 'published-perpustakaan',
    institutionKey: 'perpustakaan',
    status: 'published',
    description:
      'Data contoh: tombol darurat di toilet disabilitas tidak ada dan penunjuk arah ke fasilitas disabilitas sulit ditemukan.',
    locationDetail: 'Toilet dan lobi lantai 1',
    upvoteCount: 4,
    audit: {
      lead: 'demo',
      started: true,
      stages: [1, 2, 3, 4],
      values: [100, 100, 100, 100, 100, 100, 100, 60, 60],
    },
  },
  {
    key: 'published-puskesmas',
    institutionKey: 'puskesmas',
    status: 'published',
    description:
      'Data contoh: parkir dan jalur masuk tersedia, tetapi pencahayaan area toilet disabilitas kurang memadai.',
    locationDetail: 'Area parkir dan toilet pengunjung',
    upvoteCount: 3,
    audit: {
      lead: 'demo',
      started: true,
      stages: [1, 2, 3, 4],
      values: [60, 100, 100, 100, 60, 60, 100, 60, 30],
    },
  },
  {
    key: 'published-kantor',
    institutionKey: 'kantor',
    status: 'published',
    description:
      'Data contoh: pintu ruangan dan koridor menyempit di dekat loket pelayanan, sementara ramp tersedia.',
    locationDetail: 'Ruang pelayanan lantai 1',
    upvoteCount: 2,
    audit: {
      lead: 'demo',
      started: true,
      stages: [1, 2, 3, 4],
      values: [60, 60, 60, 100, 60, 60, 60, 30, 60],
    },
  },
  {
    key: 'published-gedung',
    institutionKey: 'gedung',
    status: 'published',
    description:
      'Data contoh: akses masuk utama hanya berupa tangga tanpa ramp dan beda tinggi lantai cukup tinggi.',
    locationDetail: 'Pintu masuk utama dan serambi',
    upvoteCount: 1,
    audit: {
      lead: 'demo',
      started: true,
      stages: [1, 2, 3, 4],
      values: [100, 100, 0, 100, 100, 100, 100, 60, 100],
    },
  },
  {
    key: 'submitted-puskesmas',
    institutionKey: 'puskesmas',
    status: 'submitted',
    description:
      'Data contoh: pegangan ramp di pintu samping terlepas dan jalur menuju pintu masuk tertutup pot besar.',
    locationDetail: 'Pintu samping dekat area parkir',
    upvoteCount: 4,
  },
  {
    key: 'assigned-perpustakaan',
    institutionKey: 'perpustakaan',
    status: 'assigned',
    description:
      'Data contoh: jalur pemandu di depan gedung terputus sehingga menyulitkan pengguna kursi roda.',
    locationDetail: 'Taman depan perpustakaan',
    upvoteCount: 3,
    audit: {
      lead: 'demo',
      started: false,
      stages: [],
    },
  },
  {
    key: 'in-audit-kantor',
    institutionKey: 'kantor',
    status: 'in_audit',
    description:
      'Data contoh: pintu toilet disabilitas sulit dibuka dan tombol darurat tidak berfungsi.',
    locationDetail: 'Toilet disabilitas lantai 1',
    upvoteCount: 2,
    audit: {
      lead: 'demo',
      started: true,
      stages: [1, 2],
      values: [60, 60, 100, 100, 60, 60, 60, 30, 60],
    },
  },
  {
    key: 'pending-monitor-taman',
    institutionKey: 'taman',
    status: 'pending_monitor',
    description:
      'Data contoh: akses masuk taman baca hanya berupa tangga tanpa ramp sehingga pengguna kursi roda belum dapat masuk.',
    locationDetail: 'Pintu masuk taman baca',
    upvoteCount: 1,
    audit: {
      lead: 'affiliated',
      monitor: 'monitor',
      monitorRequired: true,
      started: true,
      stages: [1, 2, 3, 4],
      values: [100, 100, 0, 100, 100, 100, 100, 100, 100],
    },
  },
  {
    key: 'rejected-gedung',
    institutionKey: 'gedung',
    status: 'rejected',
    description:
      'Data contoh: pintu masuk belakang terlalu sempit untuk kursi roda.',
    locationDetail: 'Pintu masuk belakang',
    upvoteCount: 0,
    rejectionReason:
      'Data contoh: foto bukti memperlihatkan area parkir, bukan pintu masuk yang dilaporkan.',
    audit: {
      lead: 'demo',
      started: true,
      stages: [],
    },
  },
];

function demoId(key: string): string {
  const hex = createHash('sha256')
    .update(`edutrax-demo:${key}`)
    .digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

function nextDemoTime(stepMinutes: number): Date {
  let nextMinute = demoMinuteOfDay + stepMinutes;
  if (nextMinute > WITA_DAY_END_MINUTES) {
    demoDayOffset += 1;
    nextMinute = WITA_DAY_START_MINUTES + stepMinutes;
  }
  demoMinuteOfDay = nextMinute;
  return new Date(
    BASE_TIME.getTime() +
      demoDayOffset * 24 * 60 * 60 * 1000 +
      (demoMinuteOfDay - WITA_DAY_START_MINUTES) * 60 * 1000,
  );
}

function findingFor(indicatorName: string, value: number): string {
  return (
    FINDINGS[indicatorName]?.[value] ??
    `Data contoh: ${indicatorName} bernilai ${value} sesuai hasil ukur lapangan.`
  );
}

function crc32(buffer: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuffer = Buffer.from(type, 'ascii');
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, checksum]);
}

function createDemoPng(variant: number): Buffer {
  const width = 480;
  const height = 320;
  const sky = [203, 213, 225];
  const building = variant % 2 === 0 ? [232, 227, 214] : [214, 218, 224];
  const ground = [148, 156, 168];
  const ramp = [168, 175, 184];
  const door = [121, 85, 61];
  const raw = Buffer.alloc((width * 3 + 1) * height);
  const doorLeft = 170 + (variant % 2) * 90;
  const doorRight = doorLeft + 62;
  const rampStart = variant % 2 === 0 ? 290 : 80;

  for (let y = 0; y < height; y += 1) {
    const row = y * (width * 3 + 1);
    raw[row] = 0;
    for (let x = 0; x < width; x += 1) {
      let color = sky;
      if (y > 235) {
        color = ground;
      } else if (x > 120 && x < 370 && y > 70) {
        color = building;
        if (x >= doorLeft && x <= doorRight && y > 125) {
          color = door;
        }
        if (y > 210 && y <= 235 && x > 110 && x < 380) {
          color = ground;
        }
      } else if (
        y > 235 + (x - rampStart) * 0.09 &&
        y < 270 + (x - rampStart) * 0.09 &&
        x > Math.min(rampStart, 440) &&
        x < Math.max(rampStart, 440)
      ) {
        color = ramp;
      }
      const offset = row + 1 + x * 3;
      raw[offset] = color[0];
      raw[offset + 1] = color[1];
      raw[offset + 2] = color[2];
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

async function ensureCredential(auditorUserId: string): Promise<void> {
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
      uploadedAt: BASE_TIME,
    },
  });
}

async function upsertAuditorAccount(
  email: string,
  fullName: string,
  password: string,
  homeInstitutionId: string | null,
  verifiedBy: string | null,
) {
  const passwordHash = await hashPassword(password);
  const user = await prisma.user.upsert({
    where: { email },
    create: {
      email,
      passwordHash,
      fullName,
      role: 'auditor',
      status: 'active',
      createdAt: BASE_TIME,
      updatedAt: BASE_TIME,
    },
    update: {
      passwordHash,
      fullName,
      role: 'auditor',
      status: 'active',
      updatedAt: BASE_TIME,
    },
  });
  await prisma.auditorProfile.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      homeInstitutionId,
      verifiedBy,
      verifiedAt: BASE_TIME,
      rejectionReason: null,
      createdAt: BASE_TIME,
      updatedAt: BASE_TIME,
    },
    update: {
      homeInstitutionId,
      verifiedBy,
      verifiedAt: BASE_TIME,
      rejectionReason: null,
      updatedAt: BASE_TIME,
    },
  });
  await ensureCredential(user.id);
  return user;
}

async function main() {
  const adminEmail =
    process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase() ??
    'admin@edutrax.local';
  const userEmail =
    process.env.SEED_USER_EMAIL?.trim().toLowerCase() ??
    'pengguna@edutrax.local';
  const auditorEmail =
    process.env.SEED_AUDITOR_EMAIL?.trim().toLowerCase() ??
    'auditor@edutrax.local';
  const auditorPassword =
    process.env.SEED_AUDITOR_PASSWORD || DEFAULT_AUDITOR_PASSWORD;

  const admin = await prisma.user.findUnique({ where: { email: adminEmail } });
  const demoUser = await prisma.user.findUnique({ where: { email: userEmail } });
  const demoAuditorUser = await prisma.user.findUnique({
    where: { email: auditorEmail },
  });
  if (!admin || !demoUser || !demoAuditorUser) {
    throw new Error(
      'Akun demo belum lengkap. Jalankan seed utama (pnpm db:seed) terlebih dahulu.',
    );
  }
  if (demoUser.role !== 'user' || demoAuditorUser.role !== 'auditor') {
    throw new Error('Role akun demo tidak sesuai. Jalankan ulang seed utama.');
  }

  const activeTemplate = await prisma.checklistTemplateVersion.findFirst({
    where: { status: 'active' },
    include: {
      weights: {
        include: { indicator: { select: { zoneId: true } } },
        orderBy: [
          { stage: 'asc' },
          { zoneSortOrder: 'asc' },
          { indicatorSortOrder: 'asc' },
        ],
      },
    },
    orderBy: { versionNumber: 'desc' },
  });
  if (!activeTemplate || activeTemplate.weights.length === 0) {
    throw new Error(
      'Template audit aktif belum siap. Jalankan seed utama (pnpm db:seed) terlebih dahulu.',
    );
  }
  for (const indicatorName of MEASUREMENT_ORDER) {
    if (
      !activeTemplate.weights.some(
        (weight) => weight.indicatorName === indicatorName,
      )
    ) {
      throw new Error(
        `Template aktif belum memiliki indikator "${indicatorName}". Jalankan seed utama terlebih dahulu.`,
      );
    }
  }
  const stageEntryCounts = new Map<number, number>();
  for (const weight of activeTemplate.weights) {
    stageEntryCounts.set(
      weight.stage,
      (stageEntryCounts.get(weight.stage) ?? 0) + 1,
    );
  }

  const adminId = admin.id;
  const demoAuditor = await upsertAuditorAccount(
    demoAuditorUser.email,
    demoAuditorUser.fullName,
    auditorPassword,
    null,
    adminId,
  );
  const affiliatedAuditor = await upsertAuditorAccount(
    'auditor.afiliasi@edutrax.local',
    'Auditor Afiliasi Contoh',
    auditorPassword,
    null,
    adminId,
  );
  const monitorAccount = await upsertAuditorAccount(
    'monitor@edutrax.local',
    'Monitor Audit Contoh',
    auditorPassword,
    null,
    adminId,
  );

  const institutions = new Map<string, { id: string; slug: string }>();
  for (const definition of DEMO_INSTITUTIONS) {
    const institution = await prisma.institution.upsert({
      where: { slug: definition.slug },
      create: {
        slug: definition.slug,
        name: definition.name,
        address: definition.address,
        city: 'Balikpapan',
        description: definition.description,
        isActive: true,
        createdAt: BASE_TIME,
        updatedAt: BASE_TIME,
      },
      update: {
        name: definition.name,
        address: definition.address,
        city: 'Balikpapan',
        description: definition.description,
        isActive: true,
        updatedAt: BASE_TIME,
      },
      select: { id: true, slug: true },
    });
    institutions.set(definition.key, institution);
  }

  const taman = institutions.get('taman');
  if (!taman) {
    throw new Error('Institusi contoh Taman Baca tidak terbentuk.');
  }
  await prisma.auditorProfile.updateMany({
    where: { userId: affiliatedAuditor.id },
    data: { homeInstitutionId: taman.id },
  });
  await prisma.auditorProfile.updateMany({
    where: { userId: monitorAccount.id },
    data: { homeInstitutionId: null },
  });
  await prisma.auditorProfile.updateMany({
    where: { userId: demoAuditor.id },
    data: { homeInstitutionId: null },
  });

  const voters = [admin, demoAuditor, affiliatedAuditor, monitorAccount];

  const reportsDir = path.join(storageDir, 'reports');
  await mkdir(reportsDir, { recursive: true });

  for (const definition of DEMO_REPORTS) {
    const reportId = demoId(`report:${definition.key}`);
    const existing = await prisma.report.findUnique({
      where: { id: reportId },
      select: { id: true },
    });
    if (existing) {
      console.log(`Laporan contoh sudah ada: ${definition.key} (dilewati)`);
      continue;
    }

    const institution = institutions.get(definition.institutionKey);
    if (!institution) {
      throw new Error(
        `Institusi contoh ${definition.institutionKey} tidak ditemukan.`,
      );
    }

    const createdAt = nextDemoTime(15);
    const mediaFiles: Array<{
      key: string;
      storageKey: string;
      originalName: string;
      buffer: Buffer;
    }> = [];
    for (let index = 0; index < 2; index += 1) {
      const fileName = `demo-${definition.key}-${index + 1}.png`;
      const buffer = createDemoPng(index);
      await writeFile(path.join(reportsDir, fileName), buffer);
      mediaFiles.push({
        key: `media:${definition.key}:${index}`,
        storageKey: `reports/${fileName}`,
        originalName: `bukti-${definition.key}-${index + 1}.png`,
        buffer,
      });
    }

    let auditContent: {
      calculation: CalculatedScore;
      capReason: string | null;
      entries: Array<{
        indicatorId: string;
        stage: number;
        value: number;
        finding: string;
      }>;
      snapshotItems: Array<{
        zoneId: string;
        indicatorId: string;
        zoneName: string;
        indicatorName: string;
        zoneSortOrder: number;
        indicatorSortOrder: number;
        weight: number;
        score: number;
        finding: string;
      }>;
    } | null = null;

    if (definition.audit?.values) {
      const valueByName = new Map<string, number>();
      for (const [index, indicatorName] of MEASUREMENT_ORDER.entries()) {
        valueByName.set(indicatorName, definition.audit.values[index] ?? 0);
      }
      const scoredItems = activeTemplate.weights.map((weight) => {
        const value = valueByName.get(weight.indicatorName);
        if (value === undefined) {
          throw new Error(
            `Nilai contoh tidak tersedia untuk ${weight.indicatorName}.`,
          );
        }
        return {
          weightRow: weight,
          value,
          finding: findingFor(weight.indicatorName, value),
        };
      });
      const calculation = calculateFinalScore(
        scoredItems.map(({ weightRow, value }) => ({
          indicatorId: weightRow.indicatorId,
          indicatorName: weightRow.indicatorName,
          isCritical: weightRow.indicatorCritical,
          weight: Number(weightRow.weight),
          score: value,
        })),
      );
      auditContent = {
        calculation,
        capReason: buildScoreCapReason(
          calculation.computedScore,
          calculation.finalScore,
          calculation.criticalCauses,
        ),
        entries: scoredItems.map(({ weightRow, value, finding }) => ({
          indicatorId: weightRow.indicatorId,
          stage: weightRow.stage,
          value,
          finding,
        })),
        snapshotItems: scoredItems.map(({ weightRow, value, finding }) => ({
          zoneId: weightRow.indicator.zoneId,
          indicatorId: weightRow.indicatorId,
          zoneName: weightRow.zoneName,
          indicatorName: weightRow.indicatorName,
          zoneSortOrder: weightRow.zoneSortOrder,
          indicatorSortOrder: weightRow.indicatorSortOrder,
          weight: Number(weightRow.weight),
          score: value,
          finding,
        })),
      };
    }

    const votersForReport = voters.slice(0, Math.min(definition.upvoteCount, voters.length));
    if (votersForReport.length !== definition.upvoteCount) {
      throw new Error(
        `Jumlah dukungan contoh ${definition.key} melebihi akun demo yang tersedia.`,
      );
    }

    const upvoteTimes = votersForReport.map(() => nextDemoTime(5));
    const auditId = definition.audit ? demoId(`audit:${definition.key}`) : null;
    let assignedAt = createdAt;
    let reviewAt = createdAt;
    let auditStartedAt = createdAt;
    let stageTimes: Date[] = [];
    let completedAt: Date | null = null;
    let publishedAt = createdAt;
    let rejectedAt = createdAt;
    let pendingAt = createdAt;
    let monitorNoteAt = createdAt;
    if (definition.status !== 'submitted') {
      assignedAt = nextDemoTime(20);
    }
    if (definition.status === 'rejected') {
      reviewAt = nextDemoTime(20);
      auditStartedAt = reviewAt;
      rejectedAt = nextDemoTime(25);
    } else {
      if (definition.audit?.started) {
        reviewAt = nextDemoTime(20);
      }
      if (
        definition.status === 'in_audit' ||
        definition.status === 'pending_monitor' ||
        definition.status === 'published'
      ) {
        auditStartedAt = nextDemoTime(20);
        stageTimes = definition.audit!.stages.map(() => nextDemoTime(45));
      }
      if (definition.status === 'pending_monitor') {
        pendingAt = nextDemoTime(20);
        completedAt = stageTimes[3] ?? pendingAt;
        monitorNoteAt = nextDemoTime(10);
      }
      if (definition.status === 'published') {
        completedAt = stageTimes[3] ?? auditStartedAt;
        publishedAt = nextDemoTime(25);
      }
    }
    const reportUpdatedAt =
      definition.status === 'published'
        ? publishedAt
        : definition.status === 'pending_monitor'
          ? monitorNoteAt
          : definition.status === 'rejected'
            ? rejectedAt
            : definition.status === 'in_audit'
              ? (stageTimes[stageTimes.length - 1] ?? auditStartedAt)
              : definition.status === 'assigned'
                ? assignedAt
                : createdAt;

    let historyIndex = 0;
    const histories: Array<{
      id: string;
      fromStatus: ReportStatus | null;
      toStatus: ReportStatus;
      changedBy: string;
      reason: string | null;
      createdAt: Date;
    }> = [
      {
        id: demoId(`history:${definition.key}:${historyIndex++}`),
        fromStatus: null,
        toStatus: 'submitted',
        changedBy: demoUser.id,
        reason: null,
        createdAt,
      },
    ];
    if (
      definition.status !== 'submitted' &&
      definition.status !== 'rejected'
    ) {
      histories.push({
        id: demoId(`history:${definition.key}:${historyIndex++}`),
        fromStatus: 'submitted',
        toStatus: 'assigned',
        changedBy: admin.id,
        reason: null,
        createdAt: assignedAt,
      });
      if (definition.audit?.started) {
        histories.push({
          id: demoId(`history:${definition.key}:${historyIndex++}`),
          fromStatus: 'assigned',
          toStatus: 'in_review',
          changedBy:
            definition.audit.lead === 'affiliated'
              ? affiliatedAuditor.id
              : demoAuditor.id,
          reason: null,
          createdAt: reviewAt,
        });
      }
      if (
        definition.status === 'in_audit' ||
        definition.status === 'pending_monitor' ||
        definition.status === 'published'
      ) {
        histories.push({
          id: demoId(`history:${definition.key}:${historyIndex++}`),
          fromStatus: 'in_review',
          toStatus: 'in_audit',
          changedBy:
            definition.audit?.lead === 'affiliated'
              ? affiliatedAuditor.id
              : demoAuditor.id,
          reason: null,
          createdAt: auditStartedAt,
        });
      }
      if (definition.status === 'pending_monitor') {
        histories.push({
          id: demoId(`history:${definition.key}:${historyIndex++}`),
          fromStatus: 'in_audit',
          toStatus: 'pending_monitor',
          changedBy: affiliatedAuditor.id,
          reason: null,
          createdAt: pendingAt,
        });
      }
      if (definition.status === 'published') {
        histories.push({
          id: demoId(`history:${definition.key}:${historyIndex++}`),
          fromStatus: 'in_audit',
          toStatus: 'published',
          changedBy: demoAuditor.id,
          reason: null,
          createdAt: publishedAt,
        });
      }
    }
    if (definition.status === 'rejected') {
      histories.push({
        id: demoId(`history:${definition.key}:${historyIndex++}`),
        fromStatus: 'submitted',
        toStatus: 'assigned',
        changedBy: admin.id,
        reason: null,
        createdAt: assignedAt,
      });
      histories.push({
        id: demoId(`history:${definition.key}:${historyIndex++}`),
        fromStatus: 'assigned',
        toStatus: 'in_review',
        changedBy: demoAuditor.id,
        reason: null,
        createdAt: reviewAt,
      });
      histories.push({
        id: demoId(`history:${definition.key}:${historyIndex++}`),
        fromStatus: 'in_review',
        toStatus: 'rejected',
        changedBy: demoAuditor.id,
        reason: definition.rejectionReason ?? null,
        createdAt: rejectedAt,
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.report.create({
        data: {
          id: reportId,
          institutionId: institution.id,
          reporterId: demoUser.id,
          description: definition.description,
          locationDetail: definition.locationDetail,
          status: definition.status,
          upvoteCount: votersForReport.length,
          rejectionReason: definition.rejectionReason ?? null,
          createdAt,
          updatedAt: reportUpdatedAt,
          media: {
            create: mediaFiles.map((media, index) => ({
              id: demoId(media.key),
              storageKey: media.storageKey,
              originalName: media.originalName,
              mimeType: 'image/png',
              sizeBytes: media.buffer.length,
              sortOrder: index,
              createdAt,
            })),
          },
          upvotes: {
            create: votersForReport.map((voter, index) => ({
              userId: voter.id,
              createdAt: upvoteTimes[index],
            })),
          },
        },
      });
      await tx.reportStatusHistory.createMany({
        data: histories.map((history) => ({ ...history, reportId })),
      });

      if (definition.audit && auditId) {
        const leadId =
          definition.audit.lead === 'affiliated'
            ? affiliatedAuditor.id
            : demoAuditor.id;
        const monitorId =
          definition.audit.monitor === 'monitor' ? monitorAccount.id : null;
        const auditCompletedAt =
          definition.status === 'published' ||
          definition.status === 'pending_monitor'
            ? completedAt
            : null;
        const auditStartedDate = definition.audit.started
          ? definition.status === 'rejected'
            ? reviewAt
            : auditStartedAt
          : null;
        const auditUpdatedAt =
          definition.status === 'published'
            ? publishedAt
            : definition.status === 'pending_monitor'
              ? pendingAt
              : definition.status === 'rejected'
                ? rejectedAt
                : definition.status === 'in_audit'
                  ? (stageTimes[stageTimes.length - 1] ?? auditStartedAt)
                  : definition.status === 'assigned'
                    ? assignedAt
                    : createdAt;
        await tx.audit.create({
          data: {
            id: auditId,
            reportId,
            institutionId: institution.id,
            leadAuditorId: leadId,
            monitorAuditorId: monitorId,
            monitorRequired: definition.audit.monitorRequired ?? false,
            templateVersionId: activeTemplate.id,
            startedAt: auditStartedDate,
            completedAt: auditCompletedAt,
            monitorApprovedAt: null,
            createdAt,
            updatedAt: auditUpdatedAt,
          },
        });

        const auditLogs: Array<{
          id: string;
          actorId: string;
          action: string;
          entityType: string;
          entityId: string;
          metadata: Prisma.InputJsonObject;
          createdAt: Date;
        }> = [];
        let auditLogIndex = 0;
        const addAuditLog = (
          actorId: string,
          action: string,
          entityType: string,
          entityId: string,
          metadata: Prisma.InputJsonObject,
          createdAtLog: Date,
        ) => {
          auditLogs.push({
            id: demoId(
              `audit-log:${definition.key}:${action}:${auditLogIndex++}`,
            ),
            actorId,
            action,
            entityType,
            entityId,
            metadata,
            createdAt: createdAtLog,
          });
        };

        if (definition.status !== 'submitted') {
          addAuditLog(
            admin.id,
            'audit.assigned',
            'audit',
            auditId,
            {
              reportId,
              leadAuditorId: leadId,
              monitorAuditorId: monitorId,
              monitorRequired: definition.audit.monitorRequired ?? false,
              templateVersionId: activeTemplate.id,
              templateVersionNumber: activeTemplate.versionNumber,
            },
            assignedAt,
          );
        }

        if (definition.status === 'rejected') {
          addAuditLog(
            demoAuditor.id,
            'audit.review_started',
            'audit',
            auditId,
            { reportId },
            reviewAt,
          );
          addAuditLog(
            demoAuditor.id,
            'report.rejected',
            'report',
            reportId,
            {
              auditId,
              reason: definition.rejectionReason ?? '',
            },
            rejectedAt,
          );
        } else if (definition.status !== 'submitted') {
          if (definition.audit.started) {
            addAuditLog(
              leadId,
              'audit.review_started',
              'audit',
              auditId,
              { reportId },
              reviewAt,
            );
          }
          if (
            definition.status === 'in_audit' ||
            definition.status === 'pending_monitor' ||
            definition.status === 'published'
          ) {
            addAuditLog(
              leadId,
              'audit.review_accepted',
              'audit',
              auditId,
              { reportId },
              auditStartedAt,
            );
          }
        }

        for (const stage of definition.audit.stages) {
          const stageTime = stageTimes[stage - 1];
          if (!stageTime) {
            continue;
          }
          addAuditLog(
            leadId,
            'audit.stage_saved',
            'audit',
            auditId,
            {
              stage,
              entryCount: stageEntryCounts.get(stage) ?? 0,
            },
            stageTime,
          );
        }

        if (definition.status === 'pending_monitor') {
          addAuditLog(
            leadId,
            'audit.submitted_to_monitor',
            'audit',
            auditId,
            { reportId },
            pendingAt,
          );
          addAuditLog(
            monitorId ?? demoAuditor.id,
            'monitor.note_added',
            'audit',
            auditId,
            { reportId },
            monitorNoteAt,
          );
        }

        if (definition.status === 'published' && auditContent) {
          const snapshotId = demoId(`snapshot:${definition.key}`);
          addAuditLog(
            leadId,
            'report.published',
            'report',
            reportId,
            {
              auditId,
              snapshotId,
              totalScore: auditContent.calculation.finalScore,
              computedScore: auditContent.calculation.computedScore,
              criticalIndicatorIds: auditContent.calculation.criticalCauses.map(
                (cause) => cause.indicatorId,
              ),
              templateVersionId: activeTemplate.id,
            },
            publishedAt,
          );
          addAuditLog(
            leadId,
            'audit.published_by_lead',
            'audit',
            auditId,
            { reportId, snapshotId },
            publishedAt,
          );
        }

        await tx.auditLog.createMany({ data: auditLogs });

        for (const stage of definition.audit.stages) {
          await tx.auditStageResult.create({
            data: {
              id: demoId(`stage:${definition.key}:${stage}`),
              auditId,
              stage,
              completedAt: stageTimes[stage - 1],
              completedBy: leadId,
              updatedAt: stageTimes[stage - 1],
            },
          });
        }
        if (auditContent) {
          for (const entry of auditContent.entries) {
            await tx.auditChecklistEntry.create({
              data: {
                id: demoId(
                  `entry:${definition.key}:${entry.indicatorId}`,
                ),
                auditId,
                indicatorId: entry.indicatorId,
                stage: entry.stage,
                valueNumeric: entry.value,
                finding: entry.finding,
                updatedBy: leadId,
                updatedAt:
                  stageTimes[entry.stage - 1] ??
                  (stageTimes.length > 0
                    ? stageTimes[stageTimes.length - 1]
                    : (auditStartedAt ?? createdAt)),
              },
            });
          }
        }
        if (definition.status === 'pending_monitor') {
          await tx.monitorNote.create({
            data: {
              id: demoId(`note:${definition.key}`),
              auditId,
              authorId: monitorId ?? demoAuditor.id,
              note: 'Data contoh: catatan monitor, kesiapan ramp perlu dipastikan sebelum publikasi.',
              createdAt: monitorNoteAt,
            },
          });
        }
        if (definition.status === 'published' && auditContent) {
          await tx.scoreSnapshot.create({
            data: {
              id: demoId(`snapshot:${definition.key}`),
              institutionId: institution.id,
              auditId,
              templateVersionId: activeTemplate.id,
              totalScore: auditContent.calculation.finalScore,
              computedScore: auditContent.calculation.computedScore,
              criticalIndicatorIds:
                auditContent.calculation.criticalCauses.map(
                  (cause) => cause.indicatorId,
                ),
              publishedAt,
              createdAt: publishedAt,
              items: { create: auditContent.snapshotItems },
            },
          });
        }
      }
    });

    console.log(
      `Laporan contoh dibuat: ${definition.key} (${definition.status})`,
    );
  }

  console.log('Data demo siap.');
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
