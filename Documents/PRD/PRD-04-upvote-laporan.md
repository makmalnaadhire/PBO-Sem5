# PRD-04 — Upvote Laporan

| Field | Nilai |
| --- | --- |
| ID PRD | PRD-04 |
| Fitur | Upvote Laporan |
| Aktor utama | Pengguna Terdaftar |
| Prioritas | Must |
| Status | Draft per fitur |
| Requirement | UPV-01–UPV-02 |
| BPMN terkait | `GW_UserFitur`, `Flow_U8`, `Task_U2_Upvote`, `Flow_U12`, `Task_U2_Simpan`, `Flow_U16`, `GW_UserLanjut` |
| Konteks bersama | [README](README.md) |

## 1. Ringkasan dan Tujuan

Memberi pengguna terdaftar kemampuan mendukung laporan komunitas yang masih terbuka. Jumlah upvote menjadi sinyal prioritas untuk antrean penugasan admin, bukan komponen skor audit.

## 2. Aktor, Akses, dan Dependensi

- **Pengguna Terdaftar:** hanya role ini yang boleh upvote; wajib login. Guest melalui auth gate.
- **Auditor/Admin:** tidak menggunakan fitur ini.
- **Dependensi:** laporan status `submitted` dari [PRD-03](PRD-03-lapor-kendala.md); antrean admin di [PRD-08](PRD-08-penugasan-audit.md).

## 3. Alur dan Aturan Bisnis

1. Pengguna membuka laporan publik atau memilih laporan dari halaman fitur.
2. Pengguna menekan upvote → sistem melakukan **toggle**:
   - belum vote → tambah vote;
   - sudah vote → hapus vote.
3. Sistem memeriksa server-side: pengguna login, laporan ada, status `submitted`, bukan laporan milik sendiri (default; OQ-03).
4. Satu pengguna maksimal satu vote per laporan; constraint unik `(user_id, report_id)` mencegah duplikasi saat request bersamaan. Respons mengembalikan `voted` dan `upvote_count` terbaru.
5. Upvote ditutup saat status keluar dari `submitted` (`assigned`, `rejected`, `archived`, dan seterusnya); request baru ditolak dengan pesan jelas, vote yang sudah ada tetap tersimpan untuk riwayat.
6. Antrean admin mengurutkan laporan `submitted` berdasarkan `upvote_count` menurun, lalu waktu pembuatan paling lama.
7. Upvote tidak mengubah skor audit; nilainya hanya memengaruhi prioritas penugasan dan tampilan publik.

## 4. Kebutuhan Fungsional

| ID | Requirement | Prioritas |
| --- | --- | --- |
| UPV-01 | Toggle upvote laporan dengan constraint unik per pengguna/laporan; respons mengembalikan status vote dan jumlah terbaru. | Must |
| UPV-02 | Validasi server-side: hanya laporan `submitted`, pengguna terdaftar, bukan laporan sendiri (default), idempoten terhadap request ganda, ditutup setelah `assigned`. | Must |

## 5. Data Terkait

`report_upvotes` (`user_id`, `report_id`, `created_at`; unik `(user_id, report_id)`), `reports.upvote_count`, `reports.status`.

## 6. Kriteria Penerimaan

| ID | Kriteria |
| --- | --- |
| AC-UPV-01 | Pengguna yang belum vote menekan upvote → vote bertambah 1 dan tombol berubah menjadi state voted; menekan lagi → vote berkurang 1. |
| AC-UPV-02 | Pengguna tidak dapat meng-upvote laporannya sendiri; request ditolak tanpa mengubah jumlah vote. |
| AC-UPV-03 | Setelah laporan berstatus `assigned`, request upvote baru ditolak; jumlah vote tetap sesuai nilai terakhir sebelum penugasan; request ganda bersamaan tidak menghasilkan vote ganda. |

## 7. Di Luar Scope, Dependensi, dan OQ

- Di luar MVP: komentar, reaction selain upvote, downvote, voting anonim.
- Dependensi: PRD-01, PRD-03, PRD-08.
- OQ terkait: OQ-03.
