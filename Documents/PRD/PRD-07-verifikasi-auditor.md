# PRD-07 — Verifikasi Auditor

| Field | Nilai |
| --- | --- |
| ID PRD | PRD-07 |
| Fitur | Verifikasi Auditor |
| Aktor utama | Super Admin |
| Prioritas | Must |
| Status | Draft per fitur |
| Requirement | ADM-01–ADM-02 |
| BPMN terkait | `GW_AdminMenu`, `Flow_Ad3`, `Task_A1_Verif`, `Flow_Ad7`, `Task_A1_DB`, `Flow_Ad11`, `GW_AdminLanjut`; pengajuan dari `Task_AudReg`, `Task_AudPend`, `End_AudPend` |
| Konteks bersama | [README](README.md) |

## 1. Ringkasan dan Tujuan

Memastikan hanya auditor yang kredensialnya diverifikasi yang dapat menerima penugasan. Admin memeriksa pengajuan auditor, mencatat institusi asal untuk mendeteksi self-audit, lalu mengaktifkan atau menolak akun.

## 2. Aktor, Akses, dan Dependensi

- **Admin:** satu-satunya yang dapat melihat daftar pengajuan, memeriksa kredensial, mengubah status verifikasi, dan menetapkan `home_institution_id`.
- **Auditor:** melihat status pengajuannya sendiri lewat halaman status ([PRD-01](PRD-01-autentikasi-dan-akun.md)); tidak dapat mengubah status verifikasi.
- **Dependensi:** registrasi auditor di PRD-01; master institusi di [PRD-12](PRD-12-kelola-institusi.md); daftar auditor aktif dipakai [PRD-08](PRD-08-penugasan-audit.md).

## 3. Alur dan Aturan Bisnis

1. Admin masuk menu **Verifikasi Auditor** (`GW_AdminMenu` → `Flow_Ad3`).
2. Sistem menampilkan pengajuan auditor berstatus `pending` (nama, email, institusi asal yang diklaim, dokumen kredensial, waktu daftar).
3. Admin memeriksa dokumen kredensial. Pembukaan/unduhan dokumen kredensial dicatat ke audit log; dokumen hanya dapat diakses admin dan auditor pemilik.
4. Admin menetapkan atau mengubah `home_institution_id` (opsional untuk auditor independen; OQ-06).
5. Admin memilih **Aktifkan** atau **Tolak**:
   - Aktifkan → status `pending` → `active`; auditor dapat menerima penugasan.
   - Tolak → status `pending` → `rejected`; alasan penolakan wajib dan ditampilkan di halaman status auditor.
6. Perubahan status disimpan atomik (`Task_A1_DB`) dan dicatat di audit log; admin kembali ke `GW_AdminLanjut`.
7. Auditor `pending`/`rejected` tetap tidak dapat mengakses area auditor. Admin tidak dapat membuat akun admin dari fitur ini.

## 4. Kebutuhan Fungsional

| ID | Requirement | Prioritas |
| --- | --- | --- |
| ADM-01 | Admin dapat melihat pengajuan auditor, memeriksa kredensial, mencatat/mengubah `home_institution_id`, serta mengaktifkan atau menolak dengan alasan. | Must |
| ADM-02 | Hanya auditor `active` yang muncul di daftar kandidat penugasan; perubahan status dan akses kredensial tercatat di audit log. | Must |

## 5. Data Terkait

`users` (role auditor, `status` akun/verifikasi), `auditor_profiles` (`home_institution_id`, `verified_by`, `verified_at`, `rejection_reason`), `auditor_credentials` (file kredensial), `institutions`, `audit_logs`.

## 6. Kriteria Penerimaan

| ID | Kriteria |
| --- | --- |
| AC-VER-01 | Pengajuan `pending` yang disetujui berubah menjadi `active` dan langsung tersedia sebagai kandidat lead/monitor di PRD-08. |
| AC-VER-02 | Pengajuan yang ditolak wajib menyimpan alasan, berstatus `rejected`, dan tidak dapat dipilih sebagai auditor pada penugasan. |
| AC-VER-03 | Auditor pemilik hanya dapat mengakses kredensialnya sendiri; admin dapat mengaksesnya dengan catatan audit; pengguna lain mendapat 403. |

## 7. Di Luar Scope, Dependensi, dan OQ

- Di luar MVP: verifikasi otomatis pihak ketiga, penjadwalan wawancara, multi-verifier, role admin lain.
- OQ terkait: OQ-06 (institusi asal ganda/nullable), OQ-10 (notifikasi hasil verifikasi — Should).
