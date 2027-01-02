# PostgreSQL di EduTrax

Dokumen acuan database PostgreSQL yang dipakai backend EduTrax. Sumber utama: `compose.yaml`, `apps/api/prisma/migrations/**`, `apps/api/prisma/schema.prisma`, dan `README.md`.

## Versi dan layanan lokal

- PostgreSQL 17 (`postgres:17-alpine`) di Docker Compose, container `edutrax-postgres` (`compose.yaml`).
- Port host default: `127.0.0.1:5433` → port container `5432`; gunakan `POSTGRES_PORT` bila perlu.
- Database, user, dan password development berasal dari variabel Compose / `.env.example`; jangan dipakai untuk production.
- Volume data: `edutrax_pgdata`.
- Koneksi API memakai `DATABASE_URL` di `apps/api/.env` melalui `@prisma/adapter-pg`.

## Status SQLite

SQLite **belum dipakai** di proyek ini; database yang berjalan adalah PostgreSQL 17 (keputusan OQ-08 di ERD/PRD). Pemakaian SQLite masih menunggu jawaban dosen dan tidak diaktifkan oleh dokumentasi ini.

## Perintah database dari root

| Perintah | Fungsi |
| --- | --- |
| `pnpm db:up` | Jalankan container PostgreSQL. |
| `pnpm db:down` | Hentikan container. |
| `pnpm db:logs` | Lihat log PostgreSQL. |
| `pnpm db:migrate:deploy` | Terapkan migration yang sudah ada. |
| `pnpm db:generate` | Generate Prisma Client. |
| `pnpm db:seed` | Seed akun demo dan master audit. |
| `pnpm seed:demo` | Seed data contoh (idempoten, setelah `pnpm db:seed`). |
| `pnpm db:reset` | **Destruktif:** hapus volume `edutrax_pgdata` lalu hidupkan ulang container. Jangan dijalankan tanpa izin. |

## Migration dan constraint khusus

Migration ada di `apps/api/prisma/migrations/`:

1. `20261222170223_init_auth`
2. `20261223050628_add_master_audit`
3. `20261223053223_add_report_moderation`
4. `20261223055128_add_full_workflow`
5. `20261224090000_add_critical_score_requirements`

Constraint yang ditambahkan lewat SQL migration (`-- Custom constraints`):

| Tabel | Nama constraint/index | Aturan |
| --- | --- | --- |
| `weights` | `weights_weight_non_negative` | `weight >= 0` |
| `weights` | `weights_stage_range` | `stage BETWEEN 1 AND 4` |
| `checklist_template_versions` | `checklist_template_versions_one_open_per_status_idx` | Unique parsial per status: `WHERE status IN ('draft', 'active')` |
| `reports` | `reports_rejected_reason_required` | Status `rejected` wajib punya `rejection_reason` |
| `reports` | `reports_archived_at_required` | Status `archived` wajib punya `archived_at` |
| `reports` | `reports_upvote_count_non_negative` | `upvote_count >= 0` |
| `moderation_actions` | `moderation_actions_reason_not_blank` | `btrim(reason) <> ''` |
| `audits` | `audits_monitor_not_lead` | Monitor tidak boleh sama dengan lead |
| `audits` | `audits_monitor_required_pair` | `monitor_required` harus berpasangan dengan `monitor_auditor_id` |
| `audits` | `audits_revision_count_non_negative` | `revision_count >= 0` |
| `audit_stage_results` | `audit_stage_results_stage_range` | `stage BETWEEN 1 AND 4` |
| `audit_checklist_entries` | `audit_checklist_entries_stage_range` | `stage BETWEEN 1 AND 4` |
| `audit_checklist_entries` | `audit_checklist_entries_value_range` | `value_numeric` null atau 0–100 |
| `score_snapshots` | `score_snapshots_total_range` | `total_score` 0–100 |
| `score_snapshot_items` | `score_snapshot_items_score_range` | `score` 0–100 |
| `score_snapshot_items` | `score_snapshot_items_weight_non_negative` | `weight >= 0` |
| `report_media` | `report_media_size_positive` | `size_bytes > 0` |
| `monitor_notes` | `monitor_notes_note_not_blank` | `btrim(note) <> ''` |

Aturan integritas yang dijaga di service (bukan constraint database) dicatat di ERD, antara lain validasi lintas tabel monitor/self-audit, minimal satu foto laporan, snapshot immutable, dan audit log append-only.

## Tipe data dan zona waktu

- Semua timestamp memakai `timestamptz(6)`; nilai disimpan UTC. Tampilan aplikasi memakai WITA (`Asia/Makassar`) — lihat `apps/web/src/lib/format.ts` dan filter tanggal audit log (`+08:00` di `apps/api/src/audit-logs/audit-logs.service.ts`).
- ERD menulis "tampilan menggunakan WIB" pada bagian prinsip desain; ini berbeda dari implementasi yang memakai WITA. Selisih tersebut dicatat di [desain-tabel.md](./desain-tabel.md).
- Tipe PostgreSQL mengikuti schema Prisma: `uuid`, `varchar(n)`, `text`, `timestamptz(6)`, `smallint`, `integer`, `boolean`, `jsonb`, `decimal(p,s)`, enum, dan array `uuid[]`.

## Rujukan file

- `compose.yaml`
- `apps/api/prisma/schema.prisma`
- `apps/api/prisma/migrations/**/migration.sql`
- `apps/api/src/prisma/prisma.service.ts`
- `README.md`, `Documents/ERD/ERD-edutrax.md`
