# Desain Tabel Database EduTrax

Dokumen rancangan tabel database berdasarkan dua sumber:

- `Documents/ERD/ERD-edutrax.md`
- `apps/api/prisma/schema.prisma`
- `apps/api/prisma/migrations/**/migration.sql` (untuk constraint/index yang ditambahkan lewat SQL)

Dokumen ini adalah dokumentasi acuan, bukan migration atau perubahan schema. Database yang dipakai adalah PostgreSQL 17; SQLite belum dipakai dan tidak diaktifkan di sini.

## Konvensi penulisan

- Nama tabel = nama `@@map` di PostgreSQL; nama model Prisma ditulis dalam tanda kurung.
- Tipe ditulis dalam tipe PostgreSQL hasil pemetaan Prisma: `uuid`, `varchar(n)`, `text`, `timestamptz(6)`, `smallint`, `integer`, `boolean`, `jsonb`, `decimal(p,s)`, enum, dan array `uuid[]`.
- Semua primary key UUID diisi Prisma (`@default(uuid())`); di SQL migration kolomnya `UUID NOT NULL` tanpa default database.
- `created_at` default `CURRENT_TIMESTAMP` (Prisma `now()`); `updated_at` diisi Prisma (`@updatedAt`) dan di SQL migration `TIMESTAMPTZ(6) NOT NULL` tanpa default.
- Semua `timestamptz(6)` disimpan UTC; tampilan web memakai WITA (`Asia/Makassar`).

## Ringkasan model

| Domain | Tabel | Model Prisma |
| --- | --- | --- |
| Akun & sesi | `users` | `User` |
| Akun & sesi | `auditor_profiles` | `AuditorProfile` |
| Akun & sesi | `auditor_credentials` | `AuditorCredential` |
| Akun & sesi | `sessions` | `Session` |
| Master data | `institutions` | `Institution` |
| Master data | `zones` | `Zone` |
| Master data | `indicators` | `Indicator` |
| Master data | `checklist_template_versions` | `ChecklistTemplateVersion` |
| Master data | `weights` | `Weight` |
| Komunitas & laporan | `reports` | `Report` |
| Komunitas & laporan | `report_media` | `ReportMedia` |
| Komunitas & laporan | `report_upvotes` | `ReportUpvote` |
| Komunitas & laporan | `bookmarks` | `Bookmark` |
| Komunitas & laporan | `report_status_history` | `ReportStatusHistory` |
| Komunitas & laporan | `moderation_actions` | `ModerationAction` |
| Audit & monitoring | `audits` | `Audit` |
| Audit & monitoring | `audit_stage_results` | `AuditStageResult` |
| Audit & monitoring | `audit_checklist_entries` | `AuditChecklistEntry` |
| Audit & monitoring | `monitor_notes` | `MonitorNote` |
| Skor & ekspor | `score_snapshots` | `ScoreSnapshot` |
| Skor & ekspor | `score_snapshot_items` | `ScoreSnapshotItem` |
| Skor & ekspor | `export_logs` | `ExportLog` |
| Audit trail | `audit_logs` | `AuditLog` |

Total: 23 tabel dan 6 enum.

## Enumerasi

| Tipe enum PostgreSQL | Nilai | Model Prisma |
| --- | --- | --- |
| `user_role` | `user`, `auditor`, `admin` | `UserRole` |
| `account_status` | `pending`, `active`, `rejected` | `AccountStatus` |
| `template_status` | `draft`, `active`, `archived` | `TemplateStatus` |
| `report_status` | `submitted`, `assigned`, `in_review`, `in_audit`, `pending_monitor`, `revision_required`, `published`, `rejected`, `archived` | `ReportStatus` |
| `moderation_action` | `archive` | `ModerationActionType` |
| `export_format` | `pdf`, `csv` | `ExportFormat` |

## Detail tabel

### Akun & sesi

#### `users` (`User`)

| Kolom | Tipe | Null | Default | Catatan |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | tidak | `uuid()` (Prisma) | PK |
| `email` | `varchar(254)` | tidak | - | Unik; normalisasi lowercase di service |
| `password_hash` | `varchar(255)` | tidak | - | Hash kata sandi |
| `full_name` | `varchar(150)` | tidak | - | Nama lengkap |
| `role` | `user_role` | tidak | `user` | Peran akun |
| `status` | `account_status` | tidak | `active` | Status akun |
| `created_at` | `timestamptz(6)` | tidak | `CURRENT_TIMESTAMP` | - |
| `updated_at` | `timestamptz(6)` | tidak | diisi Prisma | `@updatedAt` |

Constraint/index: PK `id`; unique `users_email_key (email)`.

Relasi: `users` 1–0..1 `auditor_profiles` (profil auditor); 1–N `auditor_profiles.verified_by` (verifikator, `ON DELETE SET NULL`); 1–N `sessions` (`CASCADE`); 1–N `audit_logs.actor_id` (`SET NULL`); 1–N `checklist_template_versions.created_by` (`SET NULL`); 1–N `reports` (`RESTRICT`); 1–N `report_status_history.changed_by` (`SET NULL`); 1–N `moderation_actions.admin_id` (`RESTRICT`); 1–N `bookmarks` (`CASCADE`); 1–N `report_upvotes` (`CASCADE`); 1–N `audit_checklist_entries.updated_by` (`SET NULL`); 1–N `audit_stage_results.completed_by` (`SET NULL`); 1–N `monitor_notes.author_id` (`RESTRICT`); 1–N `export_logs.actor_id` (`RESTRICT`).

#### `auditor_profiles` (`AuditorProfile`)

| Kolom | Tipe | Null | Default | Catatan |
| --- | --- | --- | --- | --- |
| `user_id` | `uuid` | tidak | - | PK, FK ke `users.id` (`RESTRICT`) |
| `home_institution_id` | `uuid` | ya | - | FK ke `institutions.id` (`SET NULL`) |
| `verified_by` | `uuid` | ya | - | FK ke `users.id` (`SET NULL`) |
| `verified_at` | `timestamptz(6)` | ya | - | Waktu verifikasi |
| `rejection_reason` | `text` | ya | - | Alasan penolakan |
| `created_at` | `timestamptz(6)` | tidak | `CURRENT_TIMESTAMP` | - |
| `updated_at` | `timestamptz(6)` | tidak | diisi Prisma | `@updatedAt` |

Constraint/index: PK `user_id`; index `home_institution_id`; index `verified_by`.

Relasi: 1–1 ke `users`; N–1 ke `institutions` (institusi asal, opsional); N–1 ke `users` sebagai verifikator; 1–N `auditor_credentials`; 1–N `audits.lead_auditor_id`; 1–N `audits.monitor_auditor_id` (opsional).

#### `auditor_credentials` (`AuditorCredential`)

| Kolom | Tipe | Null | Default | Catatan |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | tidak | `uuid()` (Prisma) | PK |
| `auditor_user_id` | `uuid` | tidak | - | FK ke `auditor_profiles.user_id` (`RESTRICT`) |
| `storage_key` | `varchar(500)` | tidak | - | Unik; referensi storage privat |
| `original_name` | `varchar(255)` | tidak | - | Nama berkas asli |
| `mime_type` | `varchar(100)` | tidak | - | MIME berkas |
| `size_bytes` | `integer` | tidak | - | Ukuran berkas |
| `uploaded_at` | `timestamptz(6)` | tidak | `CURRENT_TIMESTAMP` | - |

Constraint/index: PK `id`; unique `auditor_credentials_storage_key_key (storage_key)`; index `auditor_user_id`.

Relasi: N–1 ke `auditor_profiles` (1 auditor memiliki banyak kredensial).

#### `sessions` (`Session`)

| Kolom | Tipe | Null | Default | Catatan |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | tidak | `uuid()` (Prisma) | PK |
| `user_id` | `uuid` | tidak | - | FK ke `users.id` (`CASCADE`) |
| `token_hash` | `varchar(64)` | tidak | - | Unik; hash SHA-256 token sesi |
| `expires_at` | `timestamptz(6)` | tidak | - | Waktu kedaluwarsa |
| `created_at` | `timestamptz(6)` | tidak | `CURRENT_TIMESTAMP` | - |

Constraint/index: PK `id`; unique `sessions_token_hash_key (token_hash)`; index `user_id`; index `expires_at`.

Relasi: N–1 ke `users` (`ON DELETE CASCADE`).

Catatan: `sessions` tidak ada di diagram maupun kamus entitas ERD, tetapi disebut di ERD bagian 10 dan ada di schema serta migration `20261222170223_init_auth`.

### Master data

#### `institutions` (`Institution`)

| Kolom | Tipe | Null | Default | Catatan |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | tidak | `uuid()` (Prisma) | PK |
| `name` | `varchar(200)` | tidak | - | Nama institusi |
| `slug` | `varchar(220)` | tidak | - | Unik |
| `address` | `text` | tidak | - | Alamat/lokasi |
| `city` | `varchar(120)` | tidak | - | Dikunci `Balikpapan` di validasi |
| `description` | `text` | tidak | - | Deskripsi singkat |
| `is_active` | `boolean` | tidak | `true` | Soft deactivate |
| `created_at` | `timestamptz(6)` | tidak | `CURRENT_TIMESTAMP` | - |
| `updated_at` | `timestamptz(6)` | tidak | diisi Prisma | `@updatedAt` |

Constraint/index: PK `id`; unique `institutions_slug_key (slug)`.

Relasi: 1–N `auditor_profiles.home_institution_id`; 1–N `reports`; 1–N `audits`; 1–N `bookmarks`; 1–N `score_snapshots`.

#### `zones` (`Zone`)

| Kolom | Tipe | Null | Default | Catatan |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | tidak | `uuid()` (Prisma) | PK |
| `name` | `varchar(150)` | tidak | - | Nama zona |
| `description` | `text` | ya | - | - |
| `sort_order` | `integer` | tidak | `0` | Urutan tampilan |
| `is_active` | `boolean` | tidak | `true` | - |
| `created_at` | `timestamptz(6)` | tidak | `CURRENT_TIMESTAMP` | - |
| `updated_at` | `timestamptz(6)` | tidak | diisi Prisma | `@updatedAt` |

Constraint/index: PK `id`; index `(is_active, sort_order)`.

Relasi: 1–N `indicators`; 1–N `score_snapshot_items`.

#### `indicators` (`Indicator`)

| Kolom | Tipe | Null | Default | Catatan |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | tidak | `uuid()` (Prisma) | PK |
| `zone_id` | `uuid` | tidak | - | FK ke `zones.id` (`RESTRICT`) |
| `name` | `varchar(200)` | tidak | - | Nama indikator |
| `description` | `text` | ya | - | - |
| `sort_order` | `integer` | tidak | `0` | - |
| `is_active` | `boolean` | tidak | `true` | - |
| `is_critical` | `boolean` | tidak | `false` | Penanda syarat kritis |
| `created_at` | `timestamptz(6)` | tidak | `CURRENT_TIMESTAMP` | - |
| `updated_at` | `timestamptz(6)` | tidak | diisi Prisma | `@updatedAt` |

Constraint/index: PK `id`; index `(zone_id, is_active, sort_order)`.

Relasi: N–1 `zones`; 1–N `weights`; 1–N `audit_checklist_entries`; 1–N `score_snapshot_items`.

#### `checklist_template_versions` (`ChecklistTemplateVersion`)

| Kolom | Tipe | Null | Default | Catatan |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | tidak | `uuid()` (Prisma) | PK |
| `version_number` | `integer` | tidak | - | Unik |
| `status` | `template_status` | tidak | `draft` | - |
| `created_by` | `uuid` | ya | - | FK ke `users.id` (`SET NULL`) |
| `notes` | `text` | ya | - | - |
| `created_at` | `timestamptz(6)` | tidak | `CURRENT_TIMESTAMP` | - |
| `activated_at` | `timestamptz(6)` | ya | - | - |

Constraint/index: PK `id`; unique `version_number`; index `status`; partial unique index `checklist_template_versions_one_open_per_status_idx (status) WHERE status IN ('draft', 'active')` — membatasi satu `draft` dan satu `active` pada saat yang sama.

Relasi: N–1 `users` (pembuat); 1–N `weights`; 1–N `audits`; 1–N `score_snapshots`.

#### `weights` (`Weight`)

| Kolom | Tipe | Null | Default | Catatan |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | tidak | `uuid()` (Prisma) | PK |
| `template_version_id` | `uuid` | tidak | - | FK ke `checklist_template_versions.id` (`CASCADE`) |
| `indicator_id` | `uuid` | tidak | - | FK ke `indicators.id` (`RESTRICT`) |
| `zone_name` | `varchar(150)` | tidak | - | Snapshot nama zona |
| `zone_description` | `text` | ya | - | Snapshot deskripsi zona |
| `zone_sort_order` | `integer` | tidak | - | Snapshot urutan zona |
| `indicator_name` | `varchar(200)` | tidak | - | Snapshot nama indikator |
| `indicator_description` | `text` | ya | - | Snapshot deskripsi indikator |
| `indicator_sort_order` | `integer` | tidak | - | Snapshot urutan indikator |
| `indicator_critical` | `boolean` | tidak | `false` | Snapshot syarat kritis |
| `stage` | `smallint` | tidak | `1` | Tahap audit 1–4 |
| `weight` | `decimal(12,4)` | tidak | - | Bobot tidak negatif |
| `created_at` | `timestamptz(6)` | tidak | `CURRENT_TIMESTAMP` | - |

Constraint/index: PK `id`; unique `(template_version_id, indicator_id)`; index `indicator_id`; check `weight >= 0` (`weights_weight_non_negative`); check `stage BETWEEN 1 AND 4` (`weights_stage_range`).

Relasi: N–1 `checklist_template_versions`; N–1 `indicators`. Baris `weights` adalah snapshot versi template; perubahan master tidak mengubah versi lama.

### Komunitas & laporan

#### `reports` (`Report`)

| Kolom | Tipe | Null | Default | Catatan |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | tidak | `uuid()` (Prisma) | PK |
| `institution_id` | `uuid` | tidak | - | FK ke `institutions.id` (`RESTRICT`) |
| `reporter_id` | `uuid` | tidak | - | FK ke `users.id` (`RESTRICT`) |
| `description` | `text` | tidak | - | Deskripsi kendala |
| `location_detail` | `text` | tidak | - | Lokasi detail |
| `status` | `report_status` | tidak | `submitted` | Status kanonik alur |
| `upvote_count` | `integer` | tidak | `0` | Dukungan |
| `rejection_reason` | `text` | ya | - | Wajib saat `rejected` |
| `created_at` | `timestamptz(6)` | tidak | `CURRENT_TIMESTAMP` | - |
| `updated_at` | `timestamptz(6)` | tidak | diisi Prisma | `@updatedAt` |
| `archived_at` | `timestamptz(6)` | ya | - | Wajib saat `archived` |

Constraint/index: PK `id`; index `(status, created_at)`; index `institution_id`; index `reporter_id`; check `status <> 'rejected' OR rejection_reason IS NOT NULL`; check `status <> 'archived' OR archived_at IS NOT NULL`; check `upvote_count >= 0`.

Relasi: N–1 `institutions`; N–1 `users` (pelapor); 1–N `report_status_history`; 1–N `moderation_actions`; 1–N `report_media`; 1–N `report_upvotes`; 1–0..1 `audits` (`report_id` unik di `audits`).

#### `report_media` (`ReportMedia`)

| Kolom | Tipe | Null | Default | Catatan |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | tidak | `uuid()` (Prisma) | PK |
| `report_id` | `uuid` | tidak | - | FK ke `reports.id` (`CASCADE`) |
| `storage_key` | `varchar(500)` | tidak | - | Unik; storage privat |
| `original_name` | `varchar(255)` | tidak | - | Nama berkas asli |
| `mime_type` | `varchar(100)` | tidak | - | MIME |
| `size_bytes` | `integer` | tidak | - | Ukuran berkas |
| `sort_order` | `integer` | tidak | `0` | Urutan foto |
| `created_at` | `timestamptz(6)` | tidak | `CURRENT_TIMESTAMP` | - |

Constraint/index: PK `id`; unique `storage_key`; index `report_id`; check `size_bytes > 0` (`report_media_size_positive`).

Relasi: N–1 `reports`.

#### `report_upvotes` (`ReportUpvote`)

| Kolom | Tipe | Null | Default | Catatan |
| --- | --- | --- | --- | --- |
| `user_id` | `uuid` | tidak | - | PK gabungan, FK ke `users.id` (`CASCADE`) |
| `report_id` | `uuid` | tidak | - | PK gabungan, FK ke `reports.id` (`CASCADE`) |
| `created_at` | `timestamptz(6)` | tidak | `CURRENT_TIMESTAMP` | - |

Constraint/index: PK `(user_id, report_id)`; index `report_id`.

Relasi: N–1 `users`; N–1 `reports`. Mencegah upvote ganda per pengguna/laporan.

#### `bookmarks` (`Bookmark`)

| Kolom | Tipe | Null | Default | Catatan |
| --- | --- | --- | --- | --- |
| `user_id` | `uuid` | tidak | - | PK gabungan, FK ke `users.id` (`CASCADE`) |
| `institution_id` | `uuid` | tidak | - | PK gabungan, FK ke `institutions.id` (`CASCADE`) |
| `created_at` | `timestamptz(6)` | tidak | `CURRENT_TIMESTAMP` | - |

Constraint/index: PK `(user_id, institution_id)`; index `institution_id`.

Relasi: N–1 `users`; N–1 `institutions`.

#### `report_status_history` (`ReportStatusHistory`)

| Kolom | Tipe | Null | Default | Catatan |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | tidak | `uuid()` (Prisma) | PK |
| `report_id` | `uuid` | tidak | - | FK ke `reports.id` (`CASCADE`) |
| `from_status` | `report_status` | ya | - | Null untuk status awal |
| `to_status` | `report_status` | tidak | - | Status tujuan |
| `changed_by` | `uuid` | ya | - | FK ke `users.id` (`SET NULL`) |
| `reason` | `text` | ya | - | Alasan perubahan |
| `created_at` | `timestamptz(6)` | tidak | `CURRENT_TIMESTAMP` | - |

Constraint/index: PK `id`; index `(report_id, created_at)`; index `changed_by`.

Relasi: N–1 `reports`; N–0..1 `users` (pengubah; null = sistem).

#### `moderation_actions` (`ModerationAction`)

| Kolom | Tipe | Null | Default | Catatan |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | tidak | `uuid()` (Prisma) | PK |
| `report_id` | `uuid` | tidak | - | FK ke `reports.id` (`CASCADE`) |
| `admin_id` | `uuid` | tidak | - | FK ke `users.id` (`RESTRICT`) |
| `action` | `moderation_action` | tidak | `archive` | Aksi moderasi |
| `previous_status` | `report_status` | tidak | - | Status sebelum arsip |
| `reason` | `text` | tidak | - | Wajib diisi |
| `created_at` | `timestamptz(6)` | tidak | `CURRENT_TIMESTAMP` | - |

Constraint/index: PK `id`; index `(report_id, created_at)`; index `admin_id`; check `btrim(reason) <> ''` (`moderation_actions_reason_not_blank`).

Relasi: N–1 `reports`; N–1 `users` (admin).

### Audit & monitoring

#### `audits` (`Audit`)

| Kolom | Tipe | Null | Default | Catatan |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | tidak | `uuid()` (Prisma) | PK |
| `report_id` | `uuid` | tidak | - | Unik, FK ke `reports.id` (`RESTRICT`) |
| `institution_id` | `uuid` | tidak | - | FK ke `institutions.id` (`RESTRICT`) |
| `lead_auditor_id` | `uuid` | tidak | - | FK ke `auditor_profiles.user_id` (`RESTRICT`) |
| `monitor_auditor_id` | `uuid` | ya | - | FK ke `auditor_profiles.user_id` (`RESTRICT`) |
| `monitor_required` | `boolean` | tidak | `false` | Wajib monitor untuk self-audit |
| `template_version_id` | `uuid` | tidak | - | FK ke `checklist_template_versions.id` (`RESTRICT`) |
| `started_at` | `timestamptz(6)` | ya | - | - |
| `completed_at` | `timestamptz(6)` | ya | - | - |
| `monitor_approved_at` | `timestamptz(6)` | ya | - | - |
| `revision_count` | `integer` | tidak | `0` | - |
| `created_at` | `timestamptz(6)` | tidak | `CURRENT_TIMESTAMP` | - |
| `updated_at` | `timestamptz(6)` | tidak | diisi Prisma | `@updatedAt` |

Constraint/index: PK `id`; unique `audits_report_id_key (report_id)`; index `lead_auditor_id`; index `monitor_auditor_id`; index `institution_id`; check monitor tidak sama dengan lead (`audits_monitor_not_lead`); check pasangan `monitor_required` dan `monitor_auditor_id` (`audits_monitor_required_pair`); check `revision_count >= 0`.

Relasi: 1–1 `reports`; N–1 `institutions`; N–1 `auditor_profiles` (lead); N–0..1 `auditor_profiles` (monitor); N–1 `checklist_template_versions`; 1–N `audit_stage_results`; 1–N `audit_checklist_entries`; 1–N `monitor_notes`; 1–0..1 `score_snapshots`; 1–N `export_logs`.

#### `audit_stage_results` (`AuditStageResult`)

| Kolom | Tipe | Null | Default | Catatan |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | tidak | `uuid()` (Prisma) | PK |
| `audit_id` | `uuid` | tidak | - | FK ke `audits.id` (`CASCADE`) |
| `stage` | `smallint` | tidak | - | Tahap 1–4 |
| `completed_at` | `timestamptz(6)` | ya | - | - |
| `completed_by` | `uuid` | ya | - | FK ke `users.id` (`SET NULL`) |
| `updated_at` | `timestamptz(6)` | tidak | diisi Prisma | `@updatedAt` |

Constraint/index: PK `id`; unique `(audit_id, stage)`; index `completed_by`; check `stage BETWEEN 1 AND 4`.

Relasi: N–1 `audits`; N–0..1 `users` (penyelesai tahap).

#### `audit_checklist_entries` (`AuditChecklistEntry`)

| Kolom | Tipe | Null | Default | Catatan |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | tidak | `uuid()` (Prisma) | PK |
| `audit_id` | `uuid` | tidak | - | FK ke `audits.id` (`CASCADE`) |
| `indicator_id` | `uuid` | tidak | - | FK ke `indicators.id` (`RESTRICT`) |
| `stage` | `smallint` | tidak | - | Tahap 1–4 |
| `value_numeric` | `decimal(6,2)` | ya | - | Nilai 0–100 bila ada |
| `finding` | `text` | ya | - | Temuan |
| `updated_by` | `uuid` | ya | - | FK ke `users.id` (`SET NULL`) |
| `updated_at` | `timestamptz(6)` | tidak | diisi Prisma | `@updatedAt` |

Constraint/index: PK `id`; unique `(audit_id, indicator_id)`; index `indicator_id`; index `updated_by`; check `stage BETWEEN 1 AND 4`; check `value_numeric` null atau 0–100.

Relasi: N–1 `audits`; N–1 `indicators`; N–0..1 `users` (pengubah).

#### `monitor_notes` (`MonitorNote`)

| Kolom | Tipe | Null | Default | Catatan |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | tidak | `uuid()` (Prisma) | PK |
| `audit_id` | `uuid` | tidak | - | FK ke `audits.id` (`CASCADE`) |
| `author_id` | `uuid` | tidak | - | FK ke `users.id` (`RESTRICT`) |
| `note` | `text` | tidak | - | Catatan monitor |
| `created_at` | `timestamptz(6)` | tidak | `CURRENT_TIMESTAMP` | - |

Constraint/index: PK `id`; index `(audit_id, created_at)`; index `author_id`; check `btrim(note) <> ''`.

Relasi: N–1 `audits`; N–1 `users` (penulis).

### Skor & ekspor

#### `score_snapshots` (`ScoreSnapshot`)

| Kolom | Tipe | Null | Default | Catatan |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | tidak | `uuid()` (Prisma) | PK |
| `institution_id` | `uuid` | tidak | - | FK ke `institutions.id` (`RESTRICT`) |
| `audit_id` | `uuid` | tidak | - | Unik, FK ke `audits.id` (`RESTRICT`) |
| `template_version_id` | `uuid` | tidak | - | FK ke `checklist_template_versions.id` (`RESTRICT`) |
| `total_score` | `decimal(6,2)` | tidak | - | Skor akhir 0–100 |
| `computed_score` | `decimal(6,2)` | ya | - | Skor hitungan; nullable untuk snapshot lama |
| `critical_indicator_ids` | `uuid[]` | tidak | `ARRAY[]::UUID[]` | Indikator kritis penyebab pembatasan |
| `published_at` | `timestamptz(6)` | tidak | `CURRENT_TIMESTAMP` | - |
| `created_at` | `timestamptz(6)` | tidak | `CURRENT_TIMESTAMP` | - |

Constraint/index: PK `id`; unique `score_snapshots_audit_id_key (audit_id)`; index `(institution_id, published_at)`; check `total_score` 0–100 (`score_snapshots_total_range`).

Relasi: N–1 `institutions`; 1–1 `audits`; N–1 `checklist_template_versions`; 1–N `score_snapshot_items`; 1–N `export_logs`.

#### `score_snapshot_items` (`ScoreSnapshotItem`)

| Kolom | Tipe | Null | Default | Catatan |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | tidak | `uuid()` (Prisma) | PK |
| `snapshot_id` | `uuid` | tidak | - | FK ke `score_snapshots.id` (`CASCADE`) |
| `zone_id` | `uuid` | tidak | - | FK ke `zones.id` (`RESTRICT`) |
| `indicator_id` | `uuid` | tidak | - | FK ke `indicators.id` (`RESTRICT`) |
| `zone_name` | `varchar(150)` | tidak | - | Label beku zona |
| `indicator_name` | `varchar(200)` | tidak | - | Label beku indikator |
| `zone_sort_order` | `integer` | tidak | - | Urutan zona |
| `indicator_sort_order` | `integer` | tidak | - | Urutan indikator |
| `weight` | `decimal(12,4)` | tidak | - | Bobot tidak negatif |
| `score` | `decimal(6,2)` | tidak | - | Skor 0–100 |
| `finding` | `text` | ya | - | Temuan |

Constraint/index: PK `id`; unique `(snapshot_id, indicator_id)`; index `zone_id`; index `indicator_id`; check `score` 0–100; check `weight >= 0`.

Relasi: N–1 `score_snapshots`; N–1 `zones`; N–1 `indicators`.

#### `export_logs` (`ExportLog`)

| Kolom | Tipe | Null | Default | Catatan |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | tidak | `uuid()` (Prisma) | PK |
| `audit_id` | `uuid` | tidak | - | FK ke `audits.id` (`RESTRICT`) |
| `snapshot_id` | `uuid` | tidak | - | FK ke `score_snapshots.id` (`RESTRICT`) |
| `actor_id` | `uuid` | tidak | - | FK ke `users.id` (`RESTRICT`) |
| `format` | `export_format` | tidak | - | `pdf` atau `csv` |
| `created_at` | `timestamptz(6)` | tidak | `CURRENT_TIMESTAMP` | - |

Constraint/index: PK `id`; index `(audit_id, created_at)`; index `actor_id`.

Relasi: N–1 `audits`; N–1 `score_snapshots`; N–1 `users` (aktor).

### Audit trail

#### `audit_logs` (`AuditLog`)

| Kolom | Tipe | Null | Default | Catatan |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | tidak | `uuid()` (Prisma) | PK |
| `actor_id` | `uuid` | ya | - | FK ke `users.id` (`SET NULL`) |
| `action` | `varchar(100)` | tidak | - | Kode aksi |
| `entity_type` | `varchar(100)` | tidak | - | Jenis entitas |
| `entity_id` | `uuid` | ya | - | Polimorfik, tanpa FK |
| `metadata` | `jsonb` | ya | - | Metadata tambahan |
| `created_at` | `timestamptz(6)` | tidak | `CURRENT_TIMESTAMP` | - |

Constraint/index: PK `id`; index `(entity_type, entity_id)`; index `(actor_id, created_at)`; index `created_at`.

Relasi: N–0..1 `users` (aktor). Append-only dijaga di service (tidak ada update/delete baris).

## Selisih ERD vs `schema.prisma` / migration

Catatan berikut adalah perbedaan yang ditemukan saat membandingkan `Documents/ERD/ERD-edutrax.md`, `apps/api/prisma/schema.prisma`, dan migration SQL:

1. **Tabel `sessions` tidak ada di diagram dan kamus entitas ERD.** ERD bagian 10 menyebut tabel `sessions` (dari implementasi PRD-01), dan schema/migration `20261222170223_init_auth` memilikinya. Dokumen ini memasukkannya.
2. **Kolom snapshot pada `weights` tidak lengkap di diagram ERD.** Diagram ERD hanya mencantumkan `indicator_name`, `indicator_description`, `indicator_critical`, `stage`, `weight`; schema/migration juga memiliki `zone_name`, `zone_description`, `zone_sort_order`, dan `indicator_sort_order`. Kamus ERD menyebut kolom snapshot tersebut, jadi diagramnya yang tertinggal.
3. **`report_media.original_name` tidak ada di ERD.** Diagram dan kamus ERD tidak mencantumkan `original_name`; schema dan migration `20261223055128_add_full_workflow` memilikinya (`varchar(255) NOT NULL`).
4. **Kolom `score_snapshot_items` di ERD tidak lengkap.** Diagram ERD hanya memuat `id`, `snapshot_id`, `zone_id`, `indicator_id`, `indicator_name`, `weight`, `score`; schema/migration juga memuat `zone_name`, `zone_sort_order`, `indicator_sort_order`, dan `finding`. Kamus ERD juga belum merinci kolom tersebut.
5. **Aturan versi template.** ERD bagian 7 menyebut partial unique index hanya untuk `status = 'active'`, sedangkan migration aktual membuat `checklist_template_versions_one_open_per_status_idx` dengan `WHERE status IN ('draft', 'active')` — satu `draft` dan satu `active`. Ini sejalan dengan `README.md` root, tetapi berbeda dari rumusan ERD.
6. **Zona waktu tampilan.** ERD bagian 2 menulis "tampilan menggunakan WIB"; implementasi web dan API memakai WITA (`Asia/Makassar`) — lihat `apps/web/src/lib/format.ts` dan `apps/api/src/audit-logs/audit-logs.service.ts` (`+08:00`).
7. **Index antrean laporan.** ERD bagian 8 menyarankan index `(status, upvote_count DESC, created_at ASC)` pada `reports`; schema/migration aktual hanya membuat `(status, created_at)`. Tidak ada index pada `upvote_count` di schema.
8. **Normalisasi email.** ERD menyebut email dinormalisasi lowercase sebelum disimpan/dibandingkan; schema hanya memberi `UNIQUE (email)` tanpa `lower()`/`citext`. Normalisasi dilakukan di lapisan validasi/service (contoh: `auth.schemas.ts` memakai `.toLowerCase()` untuk email).
9. **Presisi tipe tidak dirinci di diagram ERD.** ERD memakai tipe generik (`varchar`, `numeric`); schema menetapkan panjang/precision (`varchar(n)`, `decimal(12,4)`, `decimal(6,2)`, `timestamptz(6)`). Tabel di dokumen ini memakai detail dari schema/migration.

## Rujukan file

- `Documents/ERD/ERD-edutrax.md`
- `apps/api/prisma/schema.prisma`
- `apps/api/prisma/migrations/20261222170223_init_auth/migration.sql`
- `apps/api/prisma/migrations/20261223050628_add_master_audit/migration.sql`
- `apps/api/prisma/migrations/20261223053223_add_report_moderation/migration.sql`
- `apps/api/prisma/migrations/20261223055128_add_full_workflow/migration.sql`
- `apps/api/prisma/migrations/20261224090000_add_critical_score_requirements/migration.sql`
