# PRD-06 — Pantau Status Laporan

| Field | Nilai |
| --- | --- |
| ID PRD | PRD-06 |
| Fitur | Pantau Status Laporan |
| Aktor utama | Pengguna Terdaftar |
| Prioritas | Must |
| Status | Draft per fitur |
| Requirement | USR-01–USR-02 |
| BPMN terkait | `GW_UserFitur`, `Flow_U10`, `Task_U4_Pantau`, `Flow_U14`, `Task_U4_Tampil`, `Flow_U18`, `GW_UserLanjut` |
| Konteks bersama | [README](README.md) |

## 1. Ringkasan dan Tujuan

Memberi pelapor visibilitas atas laporan miliknya: daftar laporan, status terkini, riwayat perjalanan laporan, alasan penolakan, dan tautan ke hasil resmi saat sudah dipublikasikan.

## 2. Aktor, Akses, dan Dependensi

- **Pengguna Terdaftar:** hanya dapat melihat laporan miliknya (`reporter_id = user.id`). Wajib login.
- **Pengelola status:** perubahan status berasal dari [PRD-08](PRD-08-penugasan-audit.md), [PRD-09](PRD-09-pelaksanaan-audit-dan-monitoring.md), [PRD-10](PRD-10-skor-dan-publikasi.md), dan [PRD-14](PRD-14-moderasi-laporan.md).
- **Dependensi:** laporan dari [PRD-03](PRD-03-lapor-kendala.md), definisi status di README §4.

## 3. Alur dan Aturan Bisnis

1. Pengguna membuka menu “Pantau Laporan” dari `GW_UserFitur`.
2. Sistem menampilkan daftar laporan milik pengguna, terbaru lebih dulu, dengan status saat ini dan tanggal pembaruan terakhir.
3. Pengguna memilih laporan → halaman detail menampilkan:
   - deskripsi, lokasi, dan foto bukti milik pelapor;
   - linimasa status dari `submitted` hingga status terakhir;
   - alasan penolakan bila status `rejected`;
   - saat `published`, tautan ke skor institusi dan laporan resmi.
4. Catatan internal auditor/monitor, identitas auditor, dan data audit mentah tidak ditampilkan ke pelapor pada MVP (default).
5. Pengguna tidak dapat mengubah status, menghapus riwayat, atau melihat laporan pengguna lain melalui endpoint ini; percobaan akses ke ID laporan lain ditolak.
6. Setelah melihat, pengguna kembali ke `GW_UserFitur` (loop) atau logout.

## 4. Kebutuhan Fungsional

| ID | Requirement | Prioritas |
| --- | --- | --- |
| USR-01 | Daftar laporan milik pengguna dengan status terkini dan waktu pembaruan, hanya untuk reporter yang bersangkutan. | Must |
| USR-02 | Detail laporan: bukti milik pelapor, linimasa status, alasan penolakan, dan tautan hasil resmi saat `published`, tanpa membocorkan data internal/auditor. | Must |

## 5. Data Terkait

`reports`, `report_media`, `report_status_history` (status, aktor, waktu, alasan bila ada), `score_snapshots` (tautan publik saat `published`), `audit_logs`.

## 6. Kriteria Penerimaan

| ID | Kriteria |
| --- | --- |
| AC-USR-01 | Pengguna hanya melihat daftar laporan miliknya; memanggil detail laporan milik pengguna lain mengembalikan 403/404. |
| AC-USR-02 | Laporan yang ditolak menampilkan alasan penolakan; laporan yang dipublikasikan menampilkan tautan ke hasil resmi. |
| AC-USR-03 | Respons detail tidak memuat catatan internal monitor, identitas auditor, atau data audit mentah. |

## 7. Di Luar Scope, Dependensi, dan OQ

- Di luar MVP: edit/hapus laporan oleh pelapor, notifikasi push/email (Should-have; OQ-10), komentar pelapor.
- Dependensi: PRD-01, PRD-03, PRD-08, PRD-09, PRD-10, PRD-14.
