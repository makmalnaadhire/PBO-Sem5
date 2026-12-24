# PRD-01 — Autentikasi & Akun

| Field | Nilai |
| --- | --- |
| ID PRD | PRD-01 |
| Fitur | Autentikasi & Akun |
| Aktor utama | Guest, Pengguna Terdaftar, Institutional Auditor, Super Admin |
| Prioritas | Must (AUTH-01–AUTH-06), Should (AUTH-07) |
| Status | Draft per fitur |
| Requirement | AUTH-01–AUTH-07 |
| BPMN terkait | `GW_PilihPeran`, `GW_KlikInteraksi`, `Flow_AuthGate`, `GW_UserAkun`, `Task_UserLogin`, `Task_UserVal`, `Task_UserReg`, `Task_UserSave`, `GW_AudAkun`, `Task_AudLogin`, `Task_AudVal`, `Task_AudReg`, `Task_AudPend`, `End_AudPend`, `Task_AdminLogin`, `Task_AdminVal` |
| Konteks bersama | [README](README.md) |

## 1. Ringkasan dan Tujuan

Menyediakan registrasi, login, logout, pembatasan status akun, dan auth gate untuk tiga role: Pengguna, Auditor, dan Admin. Fitur ini memastikan hanya akun dengan role dan status yang tepat yang dapat mengakses area kerjanya, serta mengembalikan guest ke aksi awal setelah login.

## 2. Aktor, Akses, dan Dependensi

- **Guest:** dapat registrasi pengguna, registrasi auditor, dan login semua role. Interaksi upvote/bookmark/lapor memicu auth gate.
- **Pengguna:** registrasi langsung aktif (default); login/logout; masuk area pengguna.
- **Auditor:** registrasi berstatus `pending`; hanya auditor `active` yang dapat login ke area auditor. Verifikasi dilakukan di [PRD-07](PRD-07-verifikasi-auditor.md).
- **Admin:** akun seeded; tidak ada registrasi admin publik.
- Dependensi: PRD-02 (tujuan redirect guest), PRD-07 (aktivasi auditor), PRD-08/09 (guard area auditor).

## 3. Alur dan Aturan Bisnis

1. **Registrasi Pengguna:** isi nama, email unik, password; validasi server-side; akun berstatus `active` (default; OQ-02).
2. **Login:** kredensial divalidasi; role menentukan tujuan redirect (Pengguna → area pengguna, Auditor → tugas auditor, Admin → menu admin).
3. **Auth gate:** guest yang menekan lapor/upvote/bookmark diarahkan ke login/registrasi dengan parameter `next`. Setelah sukses, kembali ke aksi awal; hanya path internal yang diizinkan (mencegah open redirect).
4. **Registrasi Auditor:** unggah kredensial, isi institusi asal (opsional untuk auditor independen; OQ-06). Akun `pending`; tampil halaman status; tidak boleh mengakses tugas/API auditor sampai `active`.
5. **Akun pending/ditolak:** login boleh mengenali akun, tetapi area auditor ditolak dan diarahkan ke halaman status penjelasan.
6. **Logout:** mengakhiri sesi dan menghapus cookie sesi.
7. **Keamanan:** pesan login gagal generik; rate limit login/registrasi; password di-hash; validasi input; tidak membocorkan apakah email terdaftar saat login gagal.
8. Role eksklusif per akun di MVP (OQ-09).

## 4. Kebutuhan Fungsional

| ID | Requirement | Prioritas |
| --- | --- | --- |
| AUTH-01 | Registrasi pengguna dengan nama, email unik, password; validasi Zod/server-side. | Must |
| AUTH-02 | Login dan logout semua role; redirect sesuai role setelah login. | Must |
| AUTH-03 | Registrasi auditor dengan unggah kredensial dan institusi asal opsional; status awal `pending`. | Must |
| AUTH-04 | Login Super Admin memakai akun seeded. | Must |
| AUTH-05 | Auth gate mengembalikan pengguna ke aksi/halaman awal setelah login/registrasi. | Must |
| AUTH-06 | Akun auditor `pending`/`rejected` ditolak dari area dan API auditor. | Must |
| AUTH-07 | Verifikasi email dan reset password mandiri. | Should |

## 5. Data Terkait

`users` (email unik, role, status akun/verifikasi, password hash), `auditor_profiles` (`home_institution_id` nullable, `verified_by`, `verified_at`, `rejection_reason`), `auditor_credentials` (file kredensial; akses admin dan pemilik), sesi/cookie, `audit_logs`.

## 6. Kriteria Penerimaan

| ID | Kriteria |
| --- | --- |
| AC-AUTH-01 | Guest yang menekan upvote/bookmark/lapor dari halaman institusi diarahkan ke login; setelah login berhasil kembali ke halaman/aksi tersebut. URL `next` eksternal ditolak. |
| AC-AUTH-02 | Auditor `pending` atau `rejected` tidak dapat membuka halaman tugas maupun memanggil API audit (403). |
| AC-AUTH-03 | Registrasi auditor menyimpan status `pending` dan tidak muncul di daftar auditor aktif admin. |
| AC-AUTH-04 | Login dengan kredensial salah mengembalikan pesan generik dan tidak membocorkan apakah email terdaftar. |
| AC-AUTH-05 | Setelah logout, cookie sesi tidak dapat mengakses endpoint terproteksi. |

## 7. Di Luar Scope, Dependensi, dan OQ

- Di luar MVP: SSO, login sosial, multi-factor authentication, verifikasi email, reset password mandiri.
- Dependensi: PRD-07 (verifikasi auditor), PRD-08/09 (otorisasi penugasan).
- OQ terkait: OQ-02, OQ-06, OQ-09.
