# PRD-08 — Penugasan Audit

| Field | Nilai |
| --- | --- |
| ID PRD | PRD-08 |
| Fitur | Penugasan Audit |
| Aktor utama | Super Admin |
| Prioritas | Must |
| Status | Draft per fitur |
| Requirement | ADM-03–ADM-05 |
| BPMN terkait | `GW_AdminMenu`, `Flow_AdA5`, `Task_A5_Assign`, `GW_A5_NeedMonitor`, `Task_A5_PickMonitor`, `GW_A5_AssignMerge`, `Task_A5_Save`, `GW_AdminLanjut` |
| Konteks bersama | [README](README.md) |

## 1. Ringkasan dan Tujuan

Admin menentukan auditor untuk setiap laporan komunitas. Penugasan dilakukan per laporan, bukan klaim mandiri auditor. Untuk self-audit, admin wajib menunjuk monitor eksternal agar hasil audit tidak dinilai sepihak.

## 2. Aktor, Akses, dan Dependensi

- **Admin:** melihat antrean laporan `submitted`, memilih lead, dan memilih monitor bila diperlukan.
- **Auditor:** hanya melihat penugasan yang diberikan; tidak dapat mengambil laporan dari antrean global.
- **Dependensi:** auditor aktif dan `home_institution_id` dari [PRD-07](PRD-07-verifikasi-auditor.md); laporan + upvote dari [PRD-03](PRD-03-lapor-kendala.md) dan [PRD-04](PRD-04-upvote-laporan.md); pelaksanaan audit di [PRD-09](PRD-09-pelaksanaan-audit-dan-monitoring.md).

## 3. Alur dan Aturan Bisnis

1. Admin membuka menu **Penugasan Audit** (`GW_AdminMenu` → `Flow_AdA5`).
2. Sistem menampilkan antrean laporan berstatus `submitted`, diurutkan `upvote_count` menurun lalu waktu pengajuan paling lama.
3. Admin memilih laporan → memilih lead auditor dari auditor `active`. Satu auditor boleh memiliki banyak penugasan di institusi berbeda.
4. Sistem mengevaluasi self-audit:
   - `monitor_required = true` jika `lead.home_institution_id` tidak null dan sama dengan `report.institution_id`.
   - Jika self-audit → admin wajib memilih monitor lewat `Task_A5_PickMonitor`; jika bukan self-audit → langsung ke simpan.
5. Validasi monitor:
   - harus auditor `active`;
   - tidak boleh sama dengan lead;
   - `home_institution_id` monitor harus berbeda dari institusi laporan (auditor independen dengan `home_institution_id = null` dianggap eksternal).
6. `Task_A5_Save` menyimpan penugasan secara atomik: `audits` (`report_id`, `institution_id`, `lead_auditor_id`, `monitor_auditor_id`, `monitor_required`), status laporan `submitted` → `assigned`, riwayat status, dan audit log. Upvote otomatis ditutup.
7. Jika laporan sudah tidak `submitted` (misalnya request bersamaan), penyimpanan ditolak dan admin diminta memuat ulang antrean.
8. Penugasan mulai berlaku bagi lead/monitor pada daftar tugas mereka. Reassign belum tersedia di MVP (OQ-07).

## 4. Kebutuhan Fungsional

| ID | Requirement | Prioritas |
| --- | --- | --- |
| ADM-03 | Admin dapat melihat antrean laporan `submitted` (urut upvote menurun, lalu terlama) dan memilih lead auditor `active` per laporan. | Must |
| ADM-04 | Sistem mendeteksi self-audit dan mewajibkan monitor eksternal; menolak monitor yang tidak valid (tidak aktif, sama dengan lead, atau institusi asal sama dengan institusi audit). | Must |
| ADM-05 | Menyimpan penugasan lead/monitor dan transisi laporan ke `assigned` secara atomik; pencatatan riwayat dan audit log; satu auditor dapat menerima banyak penugasan lintas institusi. | Must |

## 5. Data Terkait

`reports` (`status`, `institution_id`, `upvote_count`), `audits` (`report_id`, `institution_id`, `lead_auditor_id`, `monitor_auditor_id`, `monitor_required`), `auditor_profiles`, `institutions`, `report_status_history`, `audit_logs`.

## 6. Kriteria Penerimaan

| ID | Kriteria |
| --- | --- |
| AC-ASG-01 | Antrean hanya menampilkan laporan `submitted` dan terurut berdasarkan upvote terbanyak lalu laporan terlama. |
| AC-ASG-02 | Jika lead terafiliasi dengan institusi audit, penyimpanan tanpa monitor ditolak; sistem menampilkan pesan bahwa monitor eksternal wajib dipilih. |
| AC-ASG-03 | Sistem menolak monitor yang sama dengan lead, tidak `active`, atau memiliki `home_institution_id` sama dengan institusi audit; auditor independen (`null`) diterima sebagai monitor eksternal. |
| AC-ASG-04 | Penugasan valid membuat status laporan menjadi `assigned`, menutup upvote, mencatat riwayat/audit log, dan tugas muncul di daftar tugas lead serta monitor. |
| AC-ASG-05 | Dua request assign bersamaan untuk laporan yang sama hanya menghasilkan satu penugasan aktif; request kedua ditolak. |

## 7. Di Luar Scope, Dependensi, dan OQ

- Di luar MVP: reassign sebelum audit selesai, penugasan massal/portofolio, klaim mandiri auditor, penugasan monitor opsional untuk lead eksternal.
- Dependensi: PRD-01, PRD-03, PRD-04, PRD-07, PRD-09.
- OQ terkait: OQ-06, OQ-07, OQ-10 (notifikasi penugasan — Should).
