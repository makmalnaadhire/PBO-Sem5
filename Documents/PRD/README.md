# EduTrax — Indeks dan Konteks PRD Per Fitur

Dokumen ini adalah **indeks dan konteks bersama**, bukan PRD fitur. Setiap fitur memiliki satu file PRD sendiri di folder ini.

| Field | Nilai |
| --- | --- |
| Produk | EduTrax |
| Wilayah layanan | Kota Balikpapan |
| Versi set PRD | 0.2 (dipecah per fitur) |
| Status | Draft untuk review |
| Platform | Web app: Next.js + NestJS |
| Bahasa UI | Indonesia |
| Acuan proses | [BPMN EduTrax](../BPMN/BPMN-edutrax.bpmn) |

---

## 1. Daftar PRD Fitur

| No | File PRD | Fitur | Aktor utama | Requirement |
| --- | --- | --- | --- | --- |
| 01 | [Autentikasi & Akun](PRD-01-autentikasi-dan-akun.md) | Registrasi, login/logout, auth gate, status akun | Guest, Pengguna, Auditor, Admin | AUTH-01–AUTH-07 |
| 02 | [Direktori & Skor Publik](PRD-02-direktori-dan-skor-publik.md) | Cari/filter institusi, detail skor dan laporan publik | Guest dan semua role | PUB-01–PUB-04 |
| 03 | [Lapor Kendala](PRD-03-lapor-kendala.md) | Buat laporan kendala fisik dengan foto | Pengguna | REP-01–REP-03 |
| 04 | [Upvote Laporan](PRD-04-upvote-laporan.md) | Dukung laporan dan pengaruhi prioritas antrean | Pengguna | UPV-01–UPV-02 |
| 05 | [Bookmark Institusi](PRD-05-bookmark-institusi.md) | Simpan dan kelola institusi favorit | Pengguna | BMK-01–BMK-02 |
| 06 | [Pantau Status Laporan](PRD-06-pantau-status-laporan.md) | Riwayat dan progres laporan milik pengguna | Pengguna | USR-01–USR-02 |
| 07 | [Verifikasi Auditor](PRD-07-verifikasi-auditor.md) | Verifikasi kredensial, institusi asal, aktivasi auditor | Admin | ADM-01–ADM-02 |
| 08 | [Penugasan Audit](PRD-08-penugasan-audit.md) | Penugasan lead per laporan dan monitor untuk self-audit | Admin | ADM-03–ADM-05 |
| 09 | [Pelaksanaan Audit & Monitoring](PRD-09-pelaksanaan-audit-dan-monitoring.md) | Tugas auditor, tinjau bukti, audit Tahap 1–4, monitoring dan veto | Auditor Lead, Auditor Monitor | AUD-01–AUD-04, MON-01–MON-02 |
| 10 | [Skor & Publikasi](PRD-10-skor-dan-publikasi.md) | Perhitungan skor server-side dan publikasi snapshot | Sistem, Auditor, Monitor, Admin | SCR-01–SCR-03 |
| 11 | [Ekspor Laporan Resmi](PRD-11-ekspor-laporan-resmi.md) | Ekspor laporan resmi PDF/CSV setelah publikasi | Lead/Monitor ditugaskan, Admin | EXP-01–EXP-02 |
| 12 | [Kelola Institusi](PRD-12-kelola-institusi.md) | Tambah, ubah, dan nonaktifkan master institusi | Admin | ADM-06–ADM-07 |
| 13 | [Kelola Master Audit](PRD-13-kelola-master-audit.md) | Kelola zona, indikator, bobot, dan versi template | Admin | ADM-08–ADM-10 |
| 14 | [Moderasi Laporan](PRD-14-moderasi-laporan.md) | Arsipkan laporan spam/bermasalah dengan alasan | Admin | ADM-11–ADM-12 |

Kebutuhan lintas fitur: **LOG-01** (audit log untuk aksi kritis), **NOTIF-01** (notifikasi in-app/email — Should-have, fase 2).

---

## 2. Ringkasan Produk dan Tujuan

EduTrax adalah platform pelaporan dan audit aksesibilitas infrastruktur fisik institusi dan fasilitas publik di Kota Balikpapan. Pengguna melaporkan kendala dengan bukti foto; publik memberi dukungan (upvote); admin menugaskan auditor terverifikasi untuk meninjau dan mengaudit; auditor melaksanakan audit empat tahap; skor dan laporan resmi dipublikasikan secara transparan.

| ID | Tujuan |
| --- | --- |
| G-01 | Direktori institusi dan fasilitas publik Kota Balikpapan dengan skor aksesibilitas dan laporan yang dapat diakses publik. |
| G-02 | Laporan kendala fisik dengan bukti foto yang dapat diprioritaskan lewat upvote. |
| G-03 | Audit terstandar yang ditugaskan admin, dengan monitoring eksternal wajib untuk self-audit. |
| G-04 | Akses data terbatas pada penugasan dan jejak audit lengkap untuk aksi kritis. |

**Metrik keberhasilan MVP:** alur laporan → penugasan → audit → approval monitor (bila diperlukan) → publikasi → ekspor berjalan end-to-end; 100% self-audit yang terbit memiliki monitor eksternal yang menyetujui; tidak ada akses data di luar penugasan pada pengujian RBAC; halaman utama lolos pemeriksaan aksesibilitas dasar.

---

## 3. Peran dan Matriks Hak Akses

| Peran | Deskripsi |
| --- | --- |
| **Guest** | Tanpa login; hanya mengakses informasi publik; interaksi diarahkan ke auth gate. |
| **Pengguna Terdaftar** | Akun registrasi pengguna; membuat laporan, upvote, bookmark, memantau laporan sendiri. |
| **Institutional Auditor** | Auditor aktif terverifikasi admin; dapat berperan sebagai Lead atau Monitor pada penugasan berbeda. |
| **Super Admin** | Akun seeded; verifikasi auditor, penugasan, master data, moderasi, audit log. |

Default MVP: role bersifat eksklusif per akun (OQ-09).

`✓` = boleh, `R` = hanya baca, `—` = tidak boleh.

| Kapabilitas | Guest | Pengguna | Auditor Lead | Auditor Monitor | Admin |
| --- | --- | --- | --- | --- | --- |
| Cari/filter direktori institusi | ✓ | ✓ | ✓ | ✓ | ✓ |
| Lihat skor terpublikasi & ringkasan laporan publik | ✓ | ✓ | ✓ | ✓ | ✓ |
| Buat laporan komunitas + foto | — | ✓ | — | — | — |
| Upvote laporan berstatus `submitted` | — | ✓ | — | — | — |
| Bookmark institusi | — | ✓ | — | — | — |
| Lihat status/riwayat laporan sendiri | — | ✓ | — | — | — |
| Lihat bukti laporan yang ditugaskan | — | Laporan sendiri | ✓ hanya penugasan | R hanya penugasan | ✓ |
| Mulai tinjau bukti & isi audit Tahap 1–4 | — | — | ✓ hanya penugasan | — | — |
| Catatan monitoring read-only | — | — | — | ✓ hanya penugasan | — |
| Setujui/tolak hasil audit (gate publikasi) | — | — | — | ✓ hanya penugasan | — |
| Lihat master zona/indikator/bobot | — | — | R | R | ✓ kelola |
| Verifikasi auditor & institusi asal | — | — | — | — | ✓ |
| Penugasan audit per laporan | — | — | — | — | ✓ |
| Kelola institusi | — | — | — | — | ✓ |
| Moderasi/arsip laporan | — | — | — | — | ✓ |
| Ekspor laporan resmi `published` | — | — | ✓ hanya penugasan | ✓ hanya penugasan | ✓ |
| Lihat audit log | — | — | R aktivitas sendiri | R aktivitas sendiri | ✓ |

---

## 4. Siklus Status Lintas Fitur

### 4.1 Status auditor

`pending` → `active` atau `rejected` (dipicu verifikasi admin, lihat PRD-07). Hanya auditor `active` yang dapat menerima penugasan dan mengakses workspace auditor.

### 4.2 Status laporan

| Status | Arti | Transisi berikutnya | Pemicu |
| --- | --- | --- | --- |
| `submitted` | Laporan dibuat, ringkasan tampil di feed publik, upvote dibuka | `assigned`, `archived` | Admin assign / admin moderasi |
| `assigned` | Lead dan monitor (bila wajib) ditetapkan | `in_review`, `archived` | Lead mulai tinjau / admin moderasi |
| `in_review` | Lead meninjau bukti dan validitas | `rejected`, `in_audit`, `archived` | Lead memutuskan / admin moderasi |
| `in_audit` | Lead mengerjakan audit Tahap 1–4 | `pending_monitor`, `published`, `archived` | Lead menyelesaikan semua tahap berindikator; lead mengonfirmasi terbit (tanpa monitor) / admin moderasi |
| `pending_monitor` | Menunggu keputusan monitor | `published`, `revision_required`, `archived` | Monitor approve + konfirmasi terbit / monitor reject / admin moderasi |
| `revision_required` | Monitor menolak; lead harus merevisi | `pending_monitor`, `archived` | Lead mengirim ulang hasil revisi / admin moderasi |
| `published` | Skor dan laporan resmi dipublikasikan | — (MVP) | Sistem setelah gate dan konfirmasi penerbitan terpenuhi |
| `rejected` | Tidak valid pada tinjau bukti; alasan wajib | — (MVP) | Lead pada tahap tinjau |
| `archived` | Disembunyikan admin karena spam/pelanggaran | — (MVP) | Admin moderasi |

Transisi rinci per fitur ada di PRD-03, PRD-08, PRD-09, PRD-10, dan PRD-14.

---

## 5. Aturan Lintas Fitur

- **Auth gate:** guest yang ingin lapor, upvote, atau bookmark wajib login/registrasi lalu dikembalikan ke aksi awal (hanya path internal).
- **Self-audit:** terjadi bila `home_institution_id` lead sama dengan institusi laporan. Syarat: `monitor_required = true`, monitor auditor aktif lain, bukan lead, dan `home_institution_id` monitor berbeda dari institusi audit. Auditor independen (`home_institution_id = null`) dianggap eksternal.
- **Penugasan:** admin menentukan per laporan; auditor tidak klaim mandiri; satu auditor dapat menerima penugasan di banyak institusi.
- **Batas akses:** auditor hanya mengakses laporan, bukti, dan institusi yang ditugaskan; master checklist read-only; identitas pelapor disamarkan; monitor read-only dan tidak dapat mengubah temuan lead.
- **Publikasi:** skor hanya terbit setelah semua tahap berindikator selesai dan lead atau monitor mengonfirmasi penerbitan; snapshot skor tidak berubah oleh perubahan bobot di kemudian hari. Snapshot menyimpan skor hitungan, skor akhir, dan indikator kritis penyebab pembatasan skor.
- **Moderasi:** admin hanya mengarsipkan laporan pra-`published`; takedown laporan `published` di luar MVP.
- **Upvote:** hanya untuk status `submitted`; unik per pengguna/laporan; toggle; self-upvote dilarang; ditutup setelah `assigned`.
- **Audit log (LOG-01):** verifikasi auditor, penugasan, tinjau, tahap audit, keputusan monitor, publikasi, ekspor, dan moderasi wajib tercatat (aktor, waktu, aksi, entitas).

---

## 6. Non-Functional Requirements (berlaku semua fitur)

- **Keamanan:** password di-hash kuat; RBAC dan penugasan dicek di server; cookie sesi HttpOnly/Secure/SameSite dengan perlindungan CSRF; validasi input Zod; rate limit login/registrasi/upvote/laporan/upload; validasi file upload (MIME, ekstensi, ukuran, jumlah — default JPEG/PNG/WebP, maks 5 foto × 5 MB).
- **Privasi:** identitas pelapor disamarkan untuk publik dan auditor; admin hanya melihat untuk moderasi dengan jejak audit; bukti mentah terbatas pada pelapor, auditor ditugaskan, dan admin.
- **Aksesibilitas:** target WCAG 2.2 AA; navigasi keyboard, fokus terlihat, kontras memadai, label form, pesan error terbaca screen reader; status tidak hanya lewat warna/ikon; responsif ponsel–desktop.
- **Performa:** halaman publik utama target LCP < 2,5 detik pada broadband; endpoint baca utama p95 < 500 ms.
- **Kompatibilitas:** dua versi terbaru Chrome, Edge, Firefox, Safari; tanggal/waktu locale Indonesia (WITA, `Asia/Makassar`).
- **Observability:** log terstruktur, health check API, TypeScript/lint/build lolos, pengujian RBAC dan alur kritis (self-audit, veto monitor, transisi status).

---

## 7. Arsitektur dan Pemetaan Modul

| Lapisan | Teknologi |
| --- | --- |
| Web | Next.js 16 App Router, React 19, Tailwind CSS 4, TypeScript |
| API | NestJS 12, TypeScript |
| Database | PostgreSQL 17 + Prisma 7.10.1 (diputuskan; OQ-08) |
| Validasi | Zod |
| Monorepo | pnpm workspace: `apps/web`, `apps/api` |

Modul API: `auth`, `institutions`, `reports`, `engagement` (upvote/bookmark), `auditor-admin`, `assignments`, `audits`, `scoring`, `exports`, `moderation`, `audit-logs`, serta `notifications` (Should).

Entitas kunci: `users`, `auditor_profiles`, `auditor_credentials`, `institutions`, `reports`, `report_media`, `report_upvotes`, `bookmarks`, `audits`, `audit_stage_results`, `audit_checklist_entries`, `monitor_notes`, `zones`, `indicators`, `weights`, `checklist_template_versions`, `score_snapshots`, `score_snapshot_items`, `report_status_history`, `moderation_actions`, `export_logs`, `audit_logs`.

Detail ERD ada di [ERD-edutrax.md](../ERD/ERD-edutrax.md).

---

## 8. Keputusan Terbuka dan Terkunci

| ID | Pertanyaan | Default sementara | Dampak |
| --- | --- | --- | --- |
| OQ-01 | Nama final, indikator, dan bobot tiap tahap audit? Rumus dan skala skor? | **Diputuskan:** Tahap 1 Parkir dan jalur (Parkir disabilitas 8, Jalur ke gedung 12); Tahap 2 Pintu masuk (Ramp atau akses tanpa tangga 20 — syarat kritis, Pintu masuk utama 15 — syarat kritis); Tahap 3 Sirkulasi dalam (Koridor 8, Pintu ruangan 7, Akses antarlantai 10); Tahap 4 Toilet dan informasi (Toilet disabilitas 15, Rambu dan informasi 5). Skala nilai 0–100; skor hitungan = rata-rata berbobot; skor akhir = skor hitungan, atau `min(skor hitungan, 49)` bila indikator syarat kritis bernilai di bawah 30. Ukuran teknis mengacu pada Permen PUPR 14/PRT/M/2017; bobot, skala, dan syarat kritis adalah keputusan tim. | Tidak lagi terbuka; master data, form audit, ERD, dan logika skor mengikuti keputusan ini. |
| OQ-02 | Registrasi pengguna langsung aktif atau perlu verifikasi email? Reset password masuk MVP? | Pengguna langsung aktif; verifikasi email/reset password Should-have. | Sedang — auth dan keamanan akun. |
| OQ-03 | Self-upvote dilarang? Foto bukti mentah boleh tampil publik? Takedown laporan `published`? | Self-upvote dilarang; publik hanya ringkasan; takedown published di luar MVP. | Sedang — moderasi dan privasi. |
| OQ-04 | Batas penolakan monitor sebelum eskalasi admin? | Loop revisi tanpa batas di MVP; eskalasi Should-have. | Sedang — penyelesaian sengketa. |
| OQ-05 | Ekspor wajib setiap selesai audit atau tersedia setelah publikasi? Siapa yang boleh? | Mengikuti BPMN: langkah ekspor setelah publikasi, dapat diulang selama `published`; lead/monitor ditugaskan dan admin. | Rendah–sedang — UI dan generator laporan. |
| OQ-06 | Auditor cukup satu `home_institution_id` nullable, atau multi-institusi asal? | Satu institusi asal nullable; auditor independen diperbolehkan. | Sedang — ERD dan conflict of interest. |
| OQ-07 | Reassign, draft/resume audit, SLA assignment masuk MVP? | Belum; Should-have. | Sedang — kompleksitas alur dan scheduler. |
| OQ-08 | Database yang dipakai? | **Diputuskan:** PostgreSQL 17 + Prisma 7.10.1 (Docker Compose, port host 5433). | Tidak lagi terbuka; ERD dan API mengikuti PostgreSQL. |
| OQ-09 | Role eksklusif per akun? Auditor bisa jadi pengguna komunitas? | Eksklusif di MVP. | Rendah — dapat diperluas nanti. |
| OQ-10 | Notifikasi in-app/email masuk MVP? | Should-have; MVP mengandalkan halaman status. | Sedang — scope backend/UI. |

---

## 9. Tahapan Implementasi

| Fase | Fokus |
| --- | --- |
| 0 | Finalisasi PRD per fitur, ERD, design system, kontrak API. |
| 1 | Auth/RBAC, master institusi, master audit, seed admin, direktori publik. |
| 2 | Laporan + foto, upvote, bookmark, riwayat pengguna, moderasi. |
| 3 | Verifikasi auditor, penugasan, tugas auditor, tinjau, Tahap 1–4, monitoring, skor/publikasi, ekspor. |
| 4 | Audit log, pengujian RBAC & alur kritis, audit aksesibilitas, dokumentasi. |

---

## 10. Glosarium dan Referensi

- **Lead Auditor:** auditor yang ditugaskan admin untuk meninjau dan melaksanakan audit.
- **Monitor:** auditor eksternal yang mendampingi self-audit secara read-only dan wajib menyetujui sebelum publikasi.
- **Self-audit:** lead berasal dari institusi yang diaudit.
- **Assignment:** penugasan admin per laporan yang menghubungkan lead/monitor dengan laporan/institusi.
- **Snapshot skor:** skor beku saat publikasi; tidak berubah bila master bobot diubah.
- **Auth gate:** kewajiban login sebelum guest berinteraksi.

Referensi: [BPMN EduTrax](../BPMN/BPMN-edutrax.bpmn), `README.md` root (menjalankan web/API).
