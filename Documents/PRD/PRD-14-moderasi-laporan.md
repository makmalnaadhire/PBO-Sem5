# PRD-14 — Moderasi Laporan

| Field | Nilai |
| --- | --- |
| ID PRD | PRD-14 |
| Fitur | Moderasi Laporan |
| Aktor utama | Super Admin |
| Prioritas | Must |
| Status | Draft per fitur |
| Requirement | ADM-11–ADM-12 |
| BPMN terkait | `GW_AdminMenu`, `Flow_Ad6`, `Task_A4_Mod`, `Flow_Ad10`, `Task_A4_DB`, `Flow_Ad14`, `GW_AdminLanjut` |
| Konteks bersama | [README](README.md) |

## 1. Ringkasan dan Tujuan

Memberi admin kemampuan menyingkirkan laporan spam, duplikat, atau melanggar aturan dari ruang publik dan antrean kerja. Moderasi harus beralasan, tercatat, dan tidak merusak data historis.

## 2. Aktor, Akses, dan Dependensi

- **Admin:** melihat daftar laporan untuk dimoderasi, memilih laporan, dan mengarsipkannya dengan alasan wajib.
- **Pengguna:** dapat melihat laporan miliknya berstatus `archived` beserta alasan moderasi melalui [PRD-06](PRD-06-pantau-status-laporan.md).
- **Auditor:** kehilangan akses ke laporan/bukti yang diarsipkan ([PRD-09](PRD-09-pelaksanaan-audit-dan-monitoring.md)).
- **Dependensi:** laporan ([PRD-03](PRD-03-lapor-kendala.md)), upvote ([PRD-04](PRD-04-upvote-laporan.md)), penugasan/audit ([PRD-08](PRD-08-penugasan-audit.md), [PRD-09](PRD-09-pelaksanaan-audit-dan-monitoring.md)).

## 3. Alur dan Aturan Bisnis

1. Admin membuka menu **Moderasi Laporan Publik** (`GW_AdminMenu` → `Flow_Ad6`) dan melihat daftar laporan dengan filter status/laporan.
2. Admin memilih laporan pra-`published`: `submitted`, `assigned`, `in_review`, `in_audit`, `pending_monitor`, atau `revision_required`.
3. Admin wajib mengisi alasan moderasi; menyimpan → status laporan menjadi `archived` secara atomik.
4. Efek `archived`:
   - laporan dan ringkasannya hilang dari feed publik;
   - laporan keluar dari antrean admin dan daftar tugas auditor/monitor;
   - upvote ditutup;
   - akses lead/monitor terhadap bukti laporan tersebut dicabut;
   - alasan tersimpan untuk pelapor dan audit log.
5. Laporan `published` dan `rejected` tidak dapat diarsipkan melalui fitur ini pada MVP. Takedown laporan `published` memerlukan alur unpublish/re-audit terpisah (OQ-03).
6. Moderasi tidak menghapus data historis; admin tidak dapat memulihkan laporan `archived` di MVP.
7. Semua aksi moderasi tercatat di audit log; admin kembali ke `GW_AdminLanjut`.

## 4. Kebutuhan Fungsional

| ID | Requirement | Prioritas |
| --- | --- | --- |
| ADM-11 | Admin dapat mengarsipkan laporan pra-`published` dengan alasan wajib; status berubah menjadi `archived` secara atomik. | Must |
| ADM-12 | Laporan `archived` hilang dari feed publik, antrean, dan tugas auditor; upvote ditutup; akses bukti dicabut; alasan dan aksi tercatat untuk pelapor/audit log. | Must |

## 5. Data Terkait

`reports` (`status`, `archived_at`), `moderation_actions` (`report_id`, `admin_id`, `reason`, `created_at`), `report_status_history`, `audits`/penugasan, `report_media` (akses), `audit_logs`.

## 6. Kriteria Penerimaan

| ID | Kriteria |
| --- | --- |
| AC-MOD-01 | Admin mengarsipkan laporan `submitted`/`assigned`/`in_review`/`in_audit`/`pending_monitor`/`revision_required` dengan alasan → status menjadi `archived`; tanpa alasan ditolak server. |
| AC-MOD-02 | Laporan `archived` tidak muncul di feed publik, antrean admin, maupun daftar tugas auditor; upvote baru ditolak; akses bukti auditor ditolak. |
| AC-MOD-03 | Permintaan mengarsipkan laporan `published`/`rejected` atau oleh non-admin ditolak; pelapor dapat melihat status `archived` dan alasan moderasi. |
| AC-MOD-04 | Setiap moderasi tercatat di audit log dengan aktor, waktu, laporan, dan alasan. |

## 7. Di Luar Scope, Dependensi, dan OQ

- Di luar MVP: pemulihan laporan `archived`, takedown/unpublish laporan `published`, moderasi otomatis berbasis AI, banding moderasi.
- Dependensi: PRD-03, PRD-04, PRD-06, PRD-08, PRD-09.
- OQ terkait: OQ-03.
