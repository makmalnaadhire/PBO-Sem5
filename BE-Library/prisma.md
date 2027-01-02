# Prisma di `apps/api`

Dokumen acuan Prisma 7 yang dipakai backend EduTrax. Sumber utama: `apps/api/prisma/**` dan `apps/api/src/prisma/prisma.service.ts`.

## Versi dan file konfigurasi

| Item | Nilai / lokasi |
| --- | --- |
| Prisma | `7.10.1` (`prisma`, `@prisma/client`, `@prisma/adapter-pg`) |
| Driver PostgreSQL | `pg` `8.23.1` melalui `@prisma/adapter-pg` |
| Schema | `apps/api/prisma/schema.prisma` |
| Config Prisma | `apps/api/prisma7.config.ts` |
| Migration | `apps/api/prisma/migrations/` |
| Generated client | `apps/api/src/generated/prisma` (di-ignore) |
| Seed | `apps/api/prisma/seed.ts`, `apps/api/prisma/seed-demo.ts` |

`prisma7.config.ts` membaca `DATABASE_URL` dan menetapkan `schema: "prisma/schema.prisma"` serta `migrations.path: "prisma/migrations"`.

## `PrismaService`

`apps/api/src/prisma/prisma.service.ts`:

- mewarisi `PrismaClient`;
- membuat koneksi dengan `new PrismaPg({ connectionString })` dari `process.env.DATABASE_URL`;
- gagal cepat bila `DATABASE_URL` belum diatur;
- memanggil `$connect()` di `onModuleInit` dan `$disconnect()` di `onModuleDestroy`;
- disediakan lewat `PrismaModule` dan di-inject ke service fitur.

Generated client diimpor dengan path relatif berakhiran `.js`, misalnya
`import { PrismaClient } from '../generated/prisma/client.js';`.

## Generator dan datasource

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
}
```

URL koneksi tidak ditulis di `schema.prisma`; nilainya berasal dari `DATABASE_URL` melalui `prisma7.config.ts` dan adapter `PrismaPg` di runtime.

## Konvensi schema yang dipakai

- **Nama tabel/kolom:** model PascalCase, kolom camelCase di Prisma; dipetakan ke `snake_case` PostgreSQL dengan `@map`/`@@map` (contoh `@@map("audit_logs")`, `@map("created_at")`).
- **Primary key:** UUID (`String @id @default(uuid()) @db.Uuid`), kecuali tabel relasi yang memakai `@@id([...])` gabungan.
- **Waktu:** `DateTime @db.Timestamptz(6)`; `createdAt` default `now()`; `updatedAt` memakai `@updatedAt`.
- **Teks/angka:** `@db.VarChar(n)`, `@db.Text`, `@db.Decimal(p, s)`, `@db.SmallInt`, `@db.JsonB`.
- **Array:** `String[] @db.Uuid` untuk `score_snapshots.critical_indicator_ids`.
- **Enum:** `enum` Prisma dipetakan ke tipe enum PostgreSQL dengan `@@map` (lihat [desain-tabel.md](./desain-tabel.md)).
- **Relasi:** `@relation(...)` dengan `onDelete` eksplisit: `Restrict`, `Cascade`, atau `SetNull` sesuai jenis data.
- **Index/unique:** `@unique`, `@@unique`, `@@index` di schema. Constraint yang tidak dapat diekspresikan Prisma (CHECK, partial unique index) ditambahkan lewat SQL migration.

## Daftar model

Schema saat ini memiliki 23 model:

- **Akun & sesi:** `User`, `AuditorProfile`, `AuditorCredential`, `Session`
- **Master data:** `Institution`, `Zone`, `Indicator`, `ChecklistTemplateVersion`, `Weight`
- **Komunitas & laporan:** `Report`, `ReportMedia`, `ReportUpvote`, `Bookmark`, `ReportStatusHistory`, `ModerationAction`
- **Audit & monitoring:** `Audit`, `AuditStageResult`, `AuditChecklistEntry`, `MonitorNote`
- **Skor & ekspor:** `ScoreSnapshot`, `ScoreSnapshotItem`, `ExportLog`
- **Audit trail:** `AuditLog`

Detail kolom, tipe, relasi, dan constraint tiap tabel ada di [desain-tabel.md](./desain-tabel.md).

## Migration

Migration yang ada di repo (urut waktu):

| Migration | Cakupan |
| --- | --- |
| `20261222170223_init_auth` | Enum role/status, `users`, `auditor_profiles`, `auditor_credentials`, `institutions`, `sessions`, `audit_logs`. |
| `20261223050628_add_master_audit` | `zones`, `indicators`, `checklist_template_versions`, `weights`, constraint bobot dan partial unique index versi draft/active. |
| `20261223053223_add_report_moderation` | `reports`, `report_status_history`, `moderation_actions`, check status/alasan/upvote. |
| `20261223055128_add_full_workflow` | `report_media`, `report_upvotes`, `bookmarks`, `audits`, `audit_stage_results`, `audit_checklist_entries`, `monitor_notes`, `score_snapshots`, `score_snapshot_items`, `export_logs`, dan constraint alur audit. |
| `20261224090000_add_critical_score_requirements` | Kolom `indicators.is_critical`, `weights.indicator_critical`, `score_snapshots.computed_score`, `score_snapshots.critical_indicator_ids`. |

Aturan kerja migration:

- Jangan mengedit migration lama atau menghapus data; perubahan schema dilakukan dengan migration baru.
- Constraint khusus (CHECK/partial unique index) ditulis di bagian `-- Custom constraints` pada SQL migration.
- Setelah mengubah schema (lihat `README.md` root):

```bash
pnpm --filter @edutrax/api exec prisma migrate dev --name nama_migrasi
pnpm db:generate
```

- Perintah lain dari `apps/api/package.json`: `prisma:validate`, `prisma:migrate:deploy`, `prisma:seed`, `seed:demo`, `prisma:studio`.
- `pnpm db:reset` bersifat destruktif dan tidak dijalankan otomatis; jangan jalankan pada database yang datanya harus dipertahankan.

## Pola akses data

- Service memilih kolom dengan `select` eksplisit agar respons tidak membocorkan data sensitif.
- Operasi yang melibatkan beberapa tabel dijalankan dalam `this.prisma.$transaction(async (tx) => ...)`; contohnya penulisan data utama + `audit_logs` dalam transaksi yang sama.
- Error unik dari Prisma ditangkap di service dan dipetakan ke error domain (`409`/`400`) dengan kode aplikasi.
- Baca data terurut dan terpaginasi memakai `orderBy`, `skip`, `take` di Prisma.

## Rujukan file

- `apps/api/prisma/schema.prisma`
- `apps/api/prisma7.config.ts`
- `apps/api/prisma/migrations/**/migration.sql`
- `apps/api/src/prisma/prisma.service.ts`, `apps/api/src/prisma/prisma.module.ts`
- `apps/api/prisma/seed.ts`, `apps/api/prisma/seed-demo.ts`
- `apps/api/package.json`, `README.md`
