# PRD-02 — Direktori & Skor Publik

| Field | Nilai |
| --- | --- |
| ID PRD | PRD-02 |
| Fitur | Direktori & Skor Publik |
| Aktor utama | Guest; dapat diakses semua role |
| Prioritas | Must |
| Status | Draft per fitur |
| Requirement | PUB-01–PUB-04 |
| BPMN terkait | `Start_BukaWeb`, `GW_PilihPeran`, `Flow_G2`, `Task_CariDirektori`, `Task_TampilDetail`, `GW_KlikInteraksi`, `End_Guest`, `Flow_AuthGate` |
| Konteks bersama | [README](README.md) |

## 1. Ringkasan dan Tujuan

Menyediakan etalase publik EduTrax: pengunjung dapat mencari dan memfilter institusi, melihat detail institusi, skor per zona yang sudah dipublikasikan, ringkasan laporan komunitas, dan tautan laporan resmi. Semua informasi ini dapat diakses tanpa login; aksi interaksi diarahkan ke auth gate.

## 2. Aktor, Akses, dan Dependensi

- **Guest:** akses penuh ke halaman publik tanpa login.
- **Pengguna/Auditor/Admin:** dapat melihat halaman publik yang sama.
- Interaksi lapor/upvote/bookmark dari halaman publik memicu auth gate ([PRD-01](PRD-01-autentikasi-dan-akun.md)).
- Data berasal dari master institusi ([PRD-12](PRD-12-kelola-institusi.md)), snapshot skor ([PRD-10](PRD-10-skor-dan-publikasi.md)), dan laporan komunitas ([PRD-03](PRD-03-lapor-kendala.md)).

## 3. Alur dan Aturan Bisnis

1. Guest membuka beranda → mencari berdasarkan nama/lokasi dan/atau memfilter institusi aktif.
2. Guest memilih institusi → halaman detail menampilkan profil singkat, skor zona terpublikasi terbaru, daftar laporan publik, dan tautan laporan resmi `published`.
3. Jika guest menekan upvote/bookmark/lapor → auth gate.
4. Jika tidak berinteraksi → alur guest selesai (read-only).

Aturan konten publik:

- Hanya skor dengan status `published` yang tampil; draft/audit berjalan tidak pernah tampil.
- Feed laporan publik hanya menampilkan laporan non-`rejected` dan non-`archived`; menampilkan ringkasan (deskripsi, lokasi umum, jumlah upvote, status), **tanpa identitas pelapor** dan tanpa foto bukti mentah (default; OQ-03).
- Institusi nonaktif tidak tampil di direktori publik.
- Laporan resmi hanya dapat ditautkan/diunduh jika sudah `published`.
- Halaman publik harus responsif dan aksesibel (lihat NFR di README).

## 4. Kebutuhan Fungsional

| ID | Requirement | Prioritas |
| --- | --- | --- |
| PUB-01 | Direktori institusi dengan pencarian minimal nama dan lokasi serta filter institusi aktif. | Must |
| PUB-02 | Halaman detail institusi menampilkan skor zona `published`, ringkasan laporan publik, dan tautan laporan resmi `published`. | Must |
| PUB-03 | Feed laporan publik hanya menampilkan laporan non-`rejected`/non-`archived` dengan identitas pelapor disamarkan dan tanpa bukti mentah. | Must |
| PUB-04 | Halaman publik responsif, dapat diakses tanpa login, dan memenuhi target aksesibilitas. | Must |

## 5. Data Terkait

`institutions` (aktif/nonaktif), `score_snapshots` (skor zona terbaru per institusi), `reports` (ringkasan publik), `zones`.

## 6. Kriteria Penerimaan

| ID | Kriteria |
| --- | --- |
| AC-PUB-01 | Guest dapat mencari institusi berdasarkan nama/lokasi tanpa login dan hanya melihat institusi aktif. |
| AC-PUB-02 | Skor yang belum `published` tidak muncul di halaman publik. |
| AC-PUB-03 | Laporan `rejected`/`archived` tidak muncul di feed publik. Respons API publik tidak memuat nama/email pelapor. |
| AC-PUB-04 | Guest yang menekan upvote/bookmark/lapor diarahkan ke auth gate tanpa kehilangan konteks halaman asal. |

## 7. Di Luar Scope, Dependensi, dan OQ

- Di luar MVP: peta interaktif, perbandingan institusi, peringkat publik, pencarian lanjutan berbasis kategori/indikator.
- Dependensi: PRD-01, PRD-03, PRD-10, PRD-12.
- OQ terkait: OQ-03 (visibilitas bukti dan laporan), OQ-05 (tautan ekspor).
