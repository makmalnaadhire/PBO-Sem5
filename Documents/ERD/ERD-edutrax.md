# ERD — EduTrax

| Field | Nilai |
| --- | --- |
| Produk | EduTrax |
| Wilayah data | Kota Balikpapan |
| Versi dokumen | 0.1 (Draft) |
| Database | PostgreSQL 17 + Prisma 7.10.1 (diputuskan; OQ-08) |
| Status | Draft untuk review |
| Acuan | [PRD per fitur](../PRD/README.md), [BPMN EduTrax](../BPMN/BPMN-edutrax.bpmn) |
| Diagram gambar | [ERD-edutrax.svg](./ERD-edutrax.svg) |

> ERD ini mengikuti default PRD (termasuk `home_institution_id` nullable, penugasan per laporan, monitor wajib untuk self-audit, dan snapshot skor immutable). Lingkup objek data adalah institusi, instansi layanan, dan fasilitas publik di Kota Balikpapan. Bagian yang masih bergantung pada OQ ditandai di bagian 11.

---

## 1. Ringkasan

Skema data EduTrax mendukung alur:

```text
Pengguna → Laporan → Upvote → Penugasan Admin (Lead + Monitor)
         → Audit Tahap 1–4 → Gate Monitor → Snapshot Skor → Publikasi → Ekspor
```

Entitas utama dikelompokkan menjadi:

- **Akun & akses:** `users`, `auditor_profiles`, `auditor_credentials`
- **Master data:** `institutions`, `zones`, `indicators`, `checklist_template_versions`, `weights`
- **Komunitas:** `reports`, `report_media`, `report_upvotes`, `bookmarks`, `report_status_history`
- **Audit & monitoring:** `audits`, `audit_stage_results`, `audit_checklist_entries`, `monitor_notes`
- **Skor & ekspor:** `score_snapshots`, `score_snapshot_items`, `export_logs`
- **Tata kelola:** `moderation_actions`, `audit_logs`

## 2. Prinsip Desain Skema

- **Satu sumber status alur:** status laporan dan seluruh tahap alur (`submitted` sampai `archived`) disimpan di `reports.status`. Tabel `audits` menyimpan metadata penugasan, template, dan approval, bukan salinan status.
- **Penugasan per laporan:** satu laporan maksimal memiliki satu audit (`audits.report_id` unik) pada MVP.
- **Self-audit:** `audits.monitor_required` disimpan sebagai keputusan saat penugasan; validasi institusi asal lead/monitor dilakukan di service sebelum insert.
- **Snapshot immutable:** `score_snapshots` dan `score_snapshot_items` tidak berubah setelah publikasi; perubahan master hanya berlaku untuk audit baru. Snapshot baru menyimpan `computed_score` (skor hitungan), `total_score` (skor akhir), dan `critical_indicator_ids` (indikator kritis penyebab pembatasan); snapshot lama dibiarkan tanpa perubahan kolom baru (dianggap tidak memiliki syarat kritis).
- **Akses terbatas:** rahasia/kredensial, bukti mentah, dan status internal tidak diekspos lewat relasi publik; `auditor_credentials.storage_key` dan `report_media.storage_key` adalah referensi storage privat, bukan URL publik.
- **Soft deactivate:** institusi, zona, indikator, dan akun tidak di-hard-delete bila sudah direferensikan; gunakan flag status/aktif.
- **Waktu:** semua timestamp `timestamptz` disimpan UTC; tampilan menggunakan WIB.
- **ID:** UUID untuk seluruh primary key; email dinormalisasi lowercase sebelum disimpan/dibandingkan.

---

## 3. Diagram ERD

```mermaid
%%{init: {"theme":"neutral","er":{"layoutDirection":"TB","minEntityWidth":100,"entityPadding":10}}}%%
erDiagram
    USERS ||--o| AUDITOR_PROFILES : "profil auditor"
    USERS |o--o{ AUDITOR_PROFILES : "verifikator"
    USERS ||--o{ AUDITOR_CREDENTIALS : "mengunggah kredensial"
    INSTITUTIONS |o--o{ AUDITOR_PROFILES : "institusi asal"
    USERS ||--o{ REPORTS : "membuat laporan"
    INSTITUTIONS ||--o{ REPORTS : "menerima laporan"
    REPORTS ||--|{ REPORT_MEDIA : "memiliki bukti foto"
    USERS ||--o{ REPORT_UPVOTES : "memberi upvote"
    REPORTS ||--o{ REPORT_UPVOTES : "menerima upvote"
    USERS ||--o{ BOOKMARKS : "menyimpan bookmark"
    INSTITUTIONS ||--o{ BOOKMARKS : "di-bookmark"
    REPORTS ||--o| AUDITS : "memiliki audit"
    INSTITUTIONS ||--o{ AUDITS : "menjadi objek audit"
    AUDITOR_PROFILES ||--o{ AUDITS : "lead"
    AUDITOR_PROFILES |o--o{ AUDITS : "monitor"
    CHECKLIST_TEMPLATE_VERSIONS |o--o{ AUDITS : "template audit"
    AUDITS ||--o{ AUDIT_STAGE_RESULTS : "progres tahap"
    AUDITS ||--o{ AUDIT_CHECKLIST_ENTRIES : "hasil checklist"
    INDICATORS ||--o{ AUDIT_CHECKLIST_ENTRIES : "dinilai"
    AUDITS ||--o{ MONITOR_NOTES : "catatan monitoring"
    AUDITOR_PROFILES ||--o{ MONITOR_NOTES : "menulis catatan"
    ZONES ||--o{ INDICATORS : "memiliki indikator"
    USERS ||--o{ CHECKLIST_TEMPLATE_VERSIONS : "membuat template"
    CHECKLIST_TEMPLATE_VERSIONS ||--o{ WEIGHTS : "memiliki bobot"
    INDICATORS ||--o{ WEIGHTS : "diberi bobot"
    AUDITS ||--o| SCORE_SNAPSHOTS : "menghasilkan snapshot"
    INSTITUTIONS ||--o{ SCORE_SNAPSHOTS : "memiliki skor"
    CHECKLIST_TEMPLATE_VERSIONS ||--o{ SCORE_SNAPSHOTS : "versi template skor"
    SCORE_SNAPSHOTS ||--|{ SCORE_SNAPSHOT_ITEMS : "merinci skor"
    ZONES ||--o{ SCORE_SNAPSHOT_ITEMS : "zona"
    INDICATORS ||--o{ SCORE_SNAPSHOT_ITEMS : "indikator"
    REPORTS ||--|{ REPORT_STATUS_HISTORY : "riwayat status"
    USERS |o--o{ REPORT_STATUS_HISTORY : "mengubah status"
    REPORTS ||--o{ MODERATION_ACTIONS : "dimoderasi"
    USERS ||--o{ MODERATION_ACTIONS : "admin moderator"
    AUDITS ||--o{ EXPORT_LOGS : "diekspor"
    USERS ||--o{ EXPORT_LOGS : "mengekspor"
    SCORE_SNAPSHOTS ||--o{ EXPORT_LOGS : "sumber ekspor"
    USERS |o--o{ AUDIT_LOGS : "aktor log"

    USERS {
        uuid id PK
        varchar email UK
        varchar password_hash
        varchar full_name
        user_role role
        account_status status
        timestamptz created_at
        timestamptz updated_at
    }

    AUDITOR_PROFILES {
        uuid user_id PK
        uuid home_institution_id FK
        uuid verified_by FK
        timestamptz verified_at
        text rejection_reason
        timestamptz created_at
        timestamptz updated_at
    }

    AUDITOR_CREDENTIALS {
        uuid id PK
        uuid auditor_user_id FK
        varchar storage_key UK
        varchar original_name
        varchar mime_type
        int size_bytes
        timestamptz uploaded_at
    }

    INSTITUTIONS {
        uuid id PK
        varchar name
        varchar slug UK
        text address
        varchar city
        text description
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    ZONES {
        uuid id PK
        varchar name
        text description
        int sort_order
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    INDICATORS {
        uuid id PK
        uuid zone_id FK
        varchar name
        text description
        int sort_order
        boolean is_active
        boolean is_critical
        timestamptz created_at
        timestamptz updated_at
    }

    CHECKLIST_TEMPLATE_VERSIONS {
        uuid id PK
        int version_number UK
        template_status status
        uuid created_by FK
        text notes
        timestamptz created_at
        timestamptz activated_at
    }

    WEIGHTS {
        uuid id PK
        uuid template_version_id FK
        uuid indicator_id FK
        varchar indicator_name
        text indicator_description
        boolean indicator_critical
        smallint stage
        numeric weight
        timestamptz created_at
    }

    REPORTS {
        uuid id PK
        uuid institution_id FK
        uuid reporter_id FK
        text description
        text location_detail
        report_status status
        int upvote_count
        text rejection_reason
        timestamptz created_at
        timestamptz updated_at
        timestamptz archived_at
    }

    REPORT_MEDIA {
        uuid id PK
        uuid report_id FK
        varchar storage_key UK
        varchar mime_type
        int size_bytes
        int sort_order
        timestamptz created_at
    }

    REPORT_UPVOTES {
        uuid user_id PK
        uuid report_id PK
        timestamptz created_at
    }

    BOOKMARKS {
        uuid user_id PK
        uuid institution_id PK
        timestamptz created_at
    }

    AUDITS {
        uuid id PK
        uuid report_id UK
        uuid institution_id FK
        uuid lead_auditor_id FK
        uuid monitor_auditor_id FK
        boolean monitor_required
        uuid template_version_id FK
        timestamptz started_at
        timestamptz completed_at
        timestamptz monitor_approved_at
        int revision_count
        timestamptz created_at
        timestamptz updated_at
    }

    AUDIT_STAGE_RESULTS {
        uuid id PK
        uuid audit_id FK
        smallint stage
        timestamptz completed_at
        uuid completed_by FK
        timestamptz updated_at
    }

    AUDIT_CHECKLIST_ENTRIES {
        uuid id PK
        uuid audit_id FK
        uuid indicator_id FK
        smallint stage
        numeric value_numeric
        text finding
        uuid updated_by FK
        timestamptz updated_at
    }

    MONITOR_NOTES {
        uuid id PK
        uuid audit_id FK
        uuid author_id FK
        text note
        timestamptz created_at
    }

    SCORE_SNAPSHOTS {
        uuid id PK
        uuid institution_id FK
        uuid audit_id UK
        uuid template_version_id FK
        numeric total_score
        numeric computed_score
        uuid[] critical_indicator_ids
        timestamptz published_at
        timestamptz created_at
    }

    SCORE_SNAPSHOT_ITEMS {
        uuid id PK
        uuid snapshot_id FK
        uuid zone_id FK
        uuid indicator_id FK
        varchar indicator_name
        numeric weight
        numeric score
    }

    REPORT_STATUS_HISTORY {
        uuid id PK
        uuid report_id FK
        report_status from_status
        report_status to_status
        uuid changed_by FK
        text reason
        timestamptz created_at
    }

    MODERATION_ACTIONS {
        uuid id PK
        uuid report_id FK
        uuid admin_id FK
        moderation_action action
        report_status previous_status
        text reason
        timestamptz created_at
    }

    EXPORT_LOGS {
        uuid id PK
        uuid audit_id FK
        uuid snapshot_id FK
        uuid actor_id FK
        export_format format
        timestamptz created_at
    }

    AUDIT_LOGS {
        uuid id PK
        uuid actor_id FK
        varchar action
        varchar entity_type
        uuid entity_id
        jsonb metadata
        timestamptz created_at
    }
```

## 4. Kamus Entitas

| Entitas | Tanggung jawab | Kolom/constraint penting |
| --- | --- | --- |
| `users` | Akun semua role | `email` unik (lowercase), `role`, `status`; status akun auditor `pending`/`active`/`rejected` disimpan di sini. |
| `auditor_profiles` | Profil auditor (1:1 dengan `users` role auditor) | `user_id` PK/FK, `home_institution_id` nullable, `verified_by`, `verified_at`, `rejection_reason`. |
| `auditor_credentials` | File kredensial pendaftaran auditor | `auditor_user_id` FK, `storage_key` unik/privat, metadata file; hanya pemilik dan admin. |
| `institutions` | Master institusi | `slug` unik, `is_active`; nonaktif tidak dihapus bila direferensikan. |
| `zones` | Zona penilaian audit | `name`, `sort_order`, `is_active`. |
| `indicators` | Indikator di dalam zona | `zone_id` FK, `is_active`, `is_critical` (boolean, default `false`, penanda syarat kritis); tidak dihapus jika sudah dirujuk hasil audit/snapshot. |
| `checklist_template_versions` | Versi master checklist/bobot | `version_number` unik, `status` (`draft`/`active`/`archived`), `created_by`; hanya satu `active`. |
| `weights` | Bobot indikator pada satu versi template | Unik `(template_version_id, indicator_id)`, `weight >= 0`; menyimpan snapshot `zone_name`, `zone_description`, `zone_sort_order`, `indicator_name`, `indicator_description`, `indicator_sort_order`, `stage`, dan `indicator_critical` agar versi lama tidak berubah saat master diperbarui; versi lama tanpa kolom ini dianggap `indicator_critical = false`. |
| `reports` | Laporan kendala + status alur | `institution_id`, `reporter_id`, `status`, `upvote_count`, `rejection_reason`; status kanonik seluruh alur. |
| `report_media` | Foto bukti laporan | `report_id`, `storage_key` privat, `mime_type`, `size_bytes`, `sort_order`; minimal 1 foto saat submit (validasi service). |
| `report_upvotes` | Upvote pengguna | PK gabungan `(user_id, report_id)`; self-upvote ditolak service; index `report_id`. |
| `bookmarks` | Bookmark institusi | PK gabungan `(user_id, institution_id)`; index `institution_id`. |
| `audits` | Penugasan + data audit per laporan | `report_id` unik, `lead_auditor_id`, `monitor_auditor_id` nullable, `monitor_required`, `template_version_id`, `monitor_approved_at`, `revision_count`. |
| `audit_stage_results` | Progres penyelesaian Tahap 1–4 | Unik `(audit_id, stage)`, `stage` 1–4, `completed_at`, `completed_by`. |
| `audit_checklist_entries` | Nilai/temuan per indikator | Unik `(audit_id, indicator_id)`; `stage`, `value_numeric`, `finding`, `updated_by`. Detail final mengikuti OQ-01. |
| `monitor_notes` | Catatan read-only monitor | `audit_id`, `author_id` (monitor), `note`, `created_at`; monitor tidak mengubah entri lead. |
| `score_snapshots` | Snapshot skor terbit | `audit_id` unik, `institution_id`, `template_version_id`, `total_score` (skor akhir), `computed_score` (skor hitungan, nullable untuk snapshot lama), `critical_indicator_ids` (array UUID indikator kritis penyebab pembatasan, default kosong), `published_at`; immutable. |
| `score_snapshot_items` | Rincian skor per indikator/zona | `snapshot_id`, `zone_id`, `indicator_id`, `indicator_name` (label beku), `weight`, `score`; unik `(snapshot_id, indicator_id)`. |
| `report_status_history` | Jejak transisi status laporan | `from_status` nullable, `to_status`, `changed_by` nullable (null = sistem), `reason`, `created_at`. |
| `moderation_actions` | Aksi moderasi admin | `report_id`, `admin_id`, `action` (`archive`), `previous_status`, `reason` wajib. |
| `export_logs` | Jejak ekspor laporan resmi | `audit_id`, `snapshot_id`, `actor_id`, `format` (`pdf`/`csv`), `created_at`. |
| `audit_logs` | Audit trail lintas fitur | `actor_id` nullable, `action`, `entity_type`, `entity_id` (polimorfik), `metadata` jsonb, `created_at`; append-only. |

## 5. Enumerasi

| Enum | Nilai | Catatan |
| --- | --- | --- |
| `user_role` | `user`, `auditor`, `admin` | Satu role eksklusif per akun (OQ-09). |
| `account_status` | `pending`, `active`, `rejected` | User/admin `active`; auditor mengikuti verifikasi admin. |
| `report_status` | `submitted`, `assigned`, `in_review`, `in_audit`, `pending_monitor`, `revision_required`, `published`, `rejected`, `archived` | Kanonik; lihat transisi di README PRD §4.2. |
| `template_status` | `draft`, `active`, `archived` | Hanya satu versi `active` (partial unique index). |
| `moderation_action` | `archive` | Aksi lain di luar MVP. |
| `export_format` | `pdf`, `csv` | Ekspor hanya untuk audit `published`. |

## 6. Relasi dan Aturan Kardinalitas Penting

- `users 1 — 0..1 auditor_profiles`: hanya user role `auditor` yang memiliki profil.
- `users 1 — 0..N reports`, `institutions 1 — 0..N reports`: laporan dimiliki satu pelapor dan satu institusi.
- `reports 1 — 1..N report_media`: laporan yang dikirim wajib memiliki minimal satu bukti foto (divalidasi service/transaksi); secara fisik tabel mengizinkan lebih dari satu.
- `reports 1 — 0..1 audits`: satu laporan memiliki paling banyak satu audit aktif; `audits.report_id` unik. Reassign di MVP memperbarui baris audit yang sama, bukan membuat baris baru.
- `auditor_profiles` → `audits`:
  - lead wajib satu (`lead_auditor_id` non-null);
  - monitor opsional (`monitor_auditor_id` nullable), tetapi wajib terisi bila `monitor_required = true`; monitor tidak boleh sama dengan lead.
- `audits 1 — 0..1 score_snapshots`: publikasi hanya membuat satu snapshot per audit; `score_snapshots.audit_id` unik.
- `score_snapshots 1 — 1..N score_snapshot_items`: snapshot harus punya rincian item; item menyimpan nama indikator saat publikasi agar tidak berubah bila master diubah.
- `reports 1 — 1..N report_status_history`: setiap pembuatan laporan dan transisi status menambah baris riwayat dalam transaksi yang sama.
- `reports 1 — 0..N moderation_actions`: minimal satu aksi saat laporan diarsipkan; laporan `published` tidak boleh masuk alur arsip MVP.
- `audit_logs.entity_id` bersifat polimorfik (tidak memiliki FK tunggal); relasi aktor tetap ke `users.id`.
- `auditor_credentials`, `report_media`, dan `score_snapshots` tidak memiliki URL publik; akses melewati lapisan otorisasi aplikasi dan storage privat.

## 7. Constraint dan Integritas Data

Constraint berikut dijalankan di service dan/atau database (check/trigger/partial index ditulis lewat raw SQL migration karena tidak semua dapat direpresentasikan di Prisma schema):

1. **Status laporan & alasan:**
   - `reports.status = 'rejected'` → `rejection_reason` wajib terisi (`CHECK (status <> 'rejected' OR rejection_reason IS NOT NULL)`).
   - `reports.status = 'archived'` → `archived_at` terisi.
   - `upvote_count >= 0`.
2. **Satu audit per laporan:** `UNIQUE (report_id)` pada `audits`.
3. **Aturan monitor:**
   - `CHECK (monitor_auditor_id IS NULL OR monitor_auditor_id <> lead_auditor_id)`.
   - `CHECK ((monitor_required AND monitor_auditor_id IS NOT NULL) OR (NOT monitor_required AND monitor_auditor_id IS NULL))` untuk MVP (tidak ada monitor untuk lead eksternal).
   - Validasi lintas tabel: jika `monitor_required`, `home_institution_id(lead) = institution_id(report)` dan `home_institution_id(monitor) <> institution_id(report)`; dilakukan service sebelum insert/update dalam transaksi.
4. **Upvote:**
   - PK `(user_id, report_id)` mencegah vote ganda.
   - Hanya untuk laporan `submitted`; self-upvote ditolak service; toggle insert/delete + update `reports.upvote_count` dalam satu transaksi (atau trigger database).
   - Saat laporan keluar dari `submitted`, upvote ditolak; nilai terakhir dibekukan.
5. **Bookmark:** PK `(user_id, institution_id)`; toggle insert/delete.
6. **Bobot & template:**
   - `UNIQUE (template_version_id, indicator_id)` pada `weights`; `weight >= 0`.
   - Hanya satu `checklist_template_versions.status = 'active'` (partial unique index `WHERE status = 'active'`).
   - Audit yang sudah berjalan tidak boleh berpindah `template_version_id`; perubahan master membuat versi baru. `weights.indicator_critical` membekukan penanda syarat kritis per versi; versi lama dianggap `false`.
7. **Snapshot immutable:** service tidak menyediakan update/delete untuk `score_snapshots`/`score_snapshot_items`; koreksi memerlukan audit/publikasi baru (di luar MVP). Migrasi kolom skor hitungan dan indikator kritis hanya bersifat aditif: snapshot lama tidak diubah (`computed_score` null, `critical_indicator_ids` kosong).
8. **Audit log append-only:** tidak ada update/delete baris `audit_logs`; akses tulis hanya dari service internal.
9. **Moderasi:** `reason` tidak boleh kosong; hanya status pra-`published` yang boleh diarsipkan; laporan `archived` tidak dapat dikembalikan di MVP.
10. **Soft deactivate:** `institutions`, `zones`, `indicators` memakai `is_active`; FK menggunakan `RESTRICT`/`SET NULL` sesuai relasi sehingga data historis tidak hilang.
11. **Multi-tenant?** Tidak ada tenant; satu platform EduTrax. Institusi adalah objek yang diaudit, bukan tenant terisolasi.

## 8. Indeks dan Performa

| Tabel | Indeks yang disarankan | Kegunaan |
| --- | --- | --- |
| `reports` | `(status, upvote_count DESC, created_at ASC)` | Antrean admin urut upvote lalu terlama. |
| `reports` | `(institution_id, status)` | Feed publik & detail institusi. |
| `reports` | `(reporter_id, created_at DESC)` | Daftar laporan milik pengguna. |
| `audits` | `(lead_auditor_id)`, `(monitor_auditor_id)`, `(institution_id)` | Daftar tugas auditor, riwayat, dan filter institusi. |
| `audit_checklist_entries` | `UNIQUE (audit_id, indicator_id)`, `(indicator_id)` | Input hasil audit per indikator. |
| `report_upvotes` | `PK (user_id, report_id)`, `(report_id)` | Cek vote unik & hitung/tampilkan per laporan. |
| `bookmarks` | `PK (user_id, institution_id)`, `(institution_id)` | Daftar bookmark pengguna & referensi institusi. |
| `score_snapshots` | `UNIQUE (audit_id)`, `(institution_id, published_at DESC)` | Skor publik terbaru per institusi. |
| `report_status_history` | `(report_id, created_at)` | Linimasa status laporan. |
| `monitor_notes` | `(audit_id, created_at)` | Catatan monitoring per audit. |
| `export_logs` | `(audit_id, created_at)`, `(actor_id)` | Jejak ekspor per audit/aktor. |
| `audit_logs` | `(entity_type, entity_id)`, `(actor_id, created_at)`, `(created_at)` | Penelusuran aktivitas dan audit trail. |

## 9. Pemetaan PRD Fitur ke Entitas

| PRD | Entitas utama |
| --- | --- |
| PRD-01 Autentikasi & Akun | `users`, `auditor_profiles`, `auditor_credentials` |
| PRD-02 Direktori & Skor Publik | `institutions`, `reports`, `score_snapshots`, `score_snapshot_items`, `zones`, `indicators` |
| PRD-03 Lapor Kendala | `reports`, `report_media`, `institutions`, `report_status_history` |
| PRD-04 Upvote Laporan | `report_upvotes`, `reports` |
| PRD-05 Bookmark Institusi | `bookmarks`, `institutions` |
| PRD-06 Pantau Status Laporan | `reports`, `report_media`, `report_status_history`, `score_snapshots` |
| PRD-07 Verifikasi Auditor | `users`, `auditor_profiles`, `auditor_credentials`, `audit_logs` |
| PRD-08 Penugasan Audit | `reports`, `audits`, `auditor_profiles`, `institutions`, `report_status_history`, `audit_logs` |
| PRD-09 Pelaksanaan Audit & Monitoring | `audits`, `audit_stage_results`, `audit_checklist_entries`, `monitor_notes`, `reports`, `report_status_history`, `audit_logs` |
| PRD-10 Skor & Publikasi | `audits`, `audit_checklist_entries`, `weights`, `checklist_template_versions`, `score_snapshots`, `score_snapshot_items` |
| PRD-11 Ekspor Laporan Resmi | `score_snapshots`, `score_snapshot_items`, `audits`, `export_logs`, `audit_logs` |
| PRD-12 Kelola Institusi | `institutions` |
| PRD-13 Kelola Master Audit | `zones`, `indicators`, `weights`, `checklist_template_versions`, `audit_checklist_entries`, `score_snapshots` |
| PRD-14 Moderasi Laporan | `reports`, `moderation_actions`, `report_status_history`, `audit_logs` |

## 10. Catatan Implementasi PostgreSQL + Prisma

- Konfigurasi proyek: PostgreSQL 17 Docker Compose di `compose.yaml` (port host `5433`), schema di `apps/api/prisma/schema.prisma`, config di `apps/api/prisma7.config.ts`, generated client di `apps/api/src/generated/prisma` (di-ignore), dan koneksi melalui `@prisma/adapter-pg`.
- Implementasi PRD-01 menambahkan tabel `sessions` (`user_id`, `token_hash` unik, `expires_at`) untuk sesi cookie opaque yang dapat dicabut saat logout; logika cookie dan guard mengikuti PRD-01.
- Implementasi PRD-13 menambahkan `zones`, `indicators`, `checklist_template_versions`, dan `weights` dengan check `weight >= 0` serta indeks unik parsial satu versi `active` dan satu versi `draft`. Snapshot label indikator/zona disimpan di `weights` saat draft disimpan dan disegarkan saat versi diterbitkan.
- Implementasi syarat kritis menambahkan `indicators.is_critical`, `weights.indicator_critical`, `score_snapshots.computed_score`, dan `score_snapshots.critical_indicator_ids` melalui migrasi aditif `20261224090000_add_critical_score_requirements`. Seed idempoten membuat 4 zona dan 9 indikator sesuai OQ-01, membekukan dua indikator kritis (Ramp atau akses tanpa tangga, Pintu masuk utama), lalu menerbitkan versi aktif baru tanpa mengubah baris `weights` versi lama.
- Implementasi PRD-14 menambahkan `reports`, `report_status_history`, dan `moderation_actions` beserta enum `report_status`/`moderation_action`. Constraint DB menjamin `rejected` punya `rejection_reason`, `archived` punya `archived_at`, `upvote_count >= 0`, dan alasan moderasi tidak kosong. Modul laporan/upvote/audit/feed di PRD-03, PRD-04, PRD-06, PRD-08, dan PRD-09 tetap menjadi konsumen status `archived` pada tahap implementasinya.
- Primary key UUID dihasilkan aplikasi/database (`gen_random_uuid()` atau `uuid()` Prisma).
- Enum PostgreSQL mengikuti daftar di bagian 5; nilai disimpan lowercase agar sama dengan PRD/API.
- Prisma dapat memodelkan relasi, enum, unique, dan index dasar. **Check constraint, partial unique index, trigger upvote_count, dan aturan lintas tabel** ditambahkan lewat SQL migration atau dijaga di service dalam transaksi.
- `reports.upvote_count` adalah denominasi yang di-update atomik bersama `report_upvotes`; lakukan `SELECT ... FOR UPDATE` atau transaksi Serializable bila perlu. Alternatif yang lebih tahan drift: trigger database.
- `audits.institution_id` disalin dari `reports.institution_id` saat penugasan dan tidak boleh diubah setelahnya; jaga di service (opsional trigger).
- Foreign key utama memakai `ON DELETE RESTRICT` untuk data yang direferensikan; media/riwayat anak memakai `CASCADE` hanya jika parent benar-benar dihapus (dalam praktik laporan tidak dihapus, hanya diarsipkan).
- `home_institution_id` memakai `ON DELETE SET NULL`; penghapusan institusi yang direferensikan sebenarnya dicegah dengan `is_active = false`.
- File (kredensial, bukti laporan, ekspor) tidak disimpan di database; database hanya menyimpan metadata dan `storage_key`. Gunakan storage privat dengan signed URL/internal streaming.
- Seed minimal: satu admin, zona/indikator/bobot versi awal, beberapa institusi contoh.

## 11. Keterbukaan dan Asumsi

| Terkait | Asumsi di ERD ini | Jika berubah |
| --- | --- | --- |
| OQ-08 | **Diputuskan:** PostgreSQL 17 + Prisma 7.10.1. | Skema dan implementasi mengikuti PostgreSQL; bila pindah DB/ORM, tipe `jsonb`, partial index, check, dan enum perlu disesuaikan. |
| OQ-01 | **Diputuskan:** Tahap 1 Parkir dan jalur (Parkir disabilitas 8, Jalur ke gedung 12), Tahap 2 Pintu masuk (Ramp atau akses tanpa tangga 20 kritis, Pintu masuk utama 15 kritis), Tahap 3 Sirkulasi dalam (Koridor 8, Pintu ruangan 7, Akses antarlantai 10), Tahap 4 Toilet dan informasi (Toilet disabilitas 15, Rambu dan informasi 5); skala 0–100; skor hitungan = rata-rata berbobot, skor akhir = `min(skor hitungan, 49)` bila indikator kritis < 30; hasil per indikator di `audit_checklist_entries` (`value_numeric`, `finding`); bobot dan penanda kritis di `weights`; skor hitungan/akhir/penyebab di snapshot. Ukuran teknis dari Permen PUPR 14/PRT/M/2017; bobot, skala, dan syarat kritis keputusan tim. | Tidak lagi terbuka; perubahan aturan skor di masa depan memerlukan versi template/migrasi baru agar snapshot lama tetap utuh. |
| OQ-06 | `home_institution_id` satu dan nullable. | Multi-afiliasi memerlukan tabel `auditor_affiliations` M:N; validasi conflict of interest ikut berubah. |
| OQ-03 | Moderasi arsip hanya pra-`published`; tidak ada takedown laporan `published`. | Takedown/re-audit butuh status/alur tambahan dan aturan snapshot baru. |
| OQ-05 | Ekspor tersedia setelah `published`; dicatat di `export_logs`. | Bila ekspor wajib per audit, tambahkan constraint/alur status ekspor. |
| OQ-07 | Satu audit per laporan (`report_id` unik), tanpa tabel reassign history terpisah (perubahan disimpan di audit log). | Reassign/re-audit memerlukan versi audit atau partial unique index untuk audit aktif. |
| OQ-10 | Tabel notifikasi belum dimasukkan ke ERD inti (fase Should). | Tambahkan `notifications` (user_id, type, payload, read_at, created_at) saat fitur masuk MVP. |
| OQ-02 | Email belum memiliki alur verifikasi; tidak ada tabel token reset/verifikasi. | Tambahkan `email_verification_tokens`/`password_reset_tokens` bila fitur masuk scope. |

**Referensi:** [PRD per fitur](../PRD/README.md) · [BPMN EduTrax](../BPMN/BPMN-edutrax.bpmn) · [Diagram SVG](./ERD-edutrax.svg)
