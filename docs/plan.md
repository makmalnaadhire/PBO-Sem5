# PLAN.md — Blueprint Implementasi Full-Stack EduTrax

Dokumen ini adalah panduan teknis bertahap untuk membangun aplikasi web **EduTrax** (Platform Audit & Transparansi Aksesibilitas Infrastruktur Fisik). Seluruh implementasi **wajib mengacu** pada dua file sumber di folder ini:
1. `prd_edutrax.md` (18 kebutuhan fungsional, alur bisnis, dan batasan ruang lingkup)
2. `ERD-edutrax.dbml` (skema 9 tabel database beserta relasi dan *unique constraint*)

> **Batasan Penting (*Out of Scope*):** EduTrax **hanya** menangani audit aksesibilitas **infrastruktur fisik** (gedung & fasilitas). Jangan menambahkan fitur audit website/WCAG digital, pembayaran, peta GPS *indoor*, atau kolom komentar bebas.

---

## 1. Stack Teknologi & Konvensi

* **Framework:** Next.js (App Router) + TypeScript
* **Styling:** Tailwind CSS (responsif *mobile-first*, dukungan mode kontras tinggi / *high-contrast*)
* **Database & ORM:** Prisma ORM dengan **SQLite** (`file:./dev.db`) untuk pengembangan lokal yang cepat (siap dipindah ke PostgreSQL/MySQL kapan saja)
* **Validasi & Mutasi:** Zod + Next.js Server Actions (atau Route Handlers untuk *upload* & ekspor file)
* **Autentikasi:** Session cookie terenkripsi (JWT/HTTP-only cookie) + *hashing* kata sandi (`bcryptjs`)
* **Penyimpanan Foto Bukti:** Simpan lokal di folder `public/uploads/` (dengan validasi tipe gambar & ukuran maks 5MB)
* **Lokalisasi:** React Context API untuk peralihan bahasa **Indonesia (ID)** dan **Inggris (EN)**

---

## 2. Aturan Bisnis Kunci (*Business Rules*)

1. **Pola *Auth Gate* (Seperti Media Sosial):**
   * **Guest (tanpa login)** hanya memiliki akses *read-only* (lihat direktori, cari/filter, lihat detail institusi & laporan terverifikasi).
   * Saat Guest mengklik tombol **Lapor Kendala**, **Konfirmasi Laporan (*Upvote*)**, atau **Simpan (*Bookmark*)**, arahkan ke `/login?callbackUrl=<url_asal>` (dengan tautan ke `/register`). Setelah login/daftar berhasil, arahkan kembali ke `<url_asal>`.
2. **Peran & Status Akun (`users`):**
   * `public_user`: Daftar mandiri → status otomatis `active`.
   * `auditor`: Daftar dengan unggah/tautan kredensial → status otomatis `pending` (tidak bisa masuk `/dashboard/auditor` sebelum disetujui `super_admin` menjadi `active`).
   * `super_admin`: Akun dibuat via *seed*.
3. **Konfirmasi Laporan (*Upvote*):**
   * Maksimal **1 konfirmasi per akun untuk setiap laporan** (`@@unique([id_report, id_user])`).
   * Bersifat *toggle* (klik pertama menambah konfirmasi, klik kedua membatalkan).
4. **Rumus Kalkulasi Skor Kepatuhan (*Real-Time*):**
   * Nilai per item indikator: `memenuhi = 100`, `sebagian = 50`, `tidak_memenuhi = 0`, `na = tidak dihitung dalam pembagi`.
   * **Skor Zona** = $\frac{\sum (\text{nilai\_item} \times \text{bobot\_indikator})}{\sum \text{bobot\_indikator\_terhitung}}$.
   * **Skor Total Institusi** = rata-rata tertimbang dari seluruh zona berdasarkan `bobot` masing-masing `audit_zones`.
   * **Kategori Status Kepatuhan:**
     * `patuh`: skor $\ge 80$
     * `perlu_perbaikan`: $50 \le \text{skor} < 80$
     * `kritis`: skor $< 50$
5. **Finalisasi Audit:**
   * Saat auditor mempublikasikan sesi audit (`status = published`), sistem otomatis memperbarui `skor_terakhir`, `status_kepatuhan`, dan `audit_terakhir` pada tabel `institutions`, serta mengubah status seluruh `public_reports` yang ditautkan (`id_audit`) menjadi `selesai`.

---

## 3. Peta Halaman (*Sitemap / App Router*)

* `/` — Beranda & Direktori Publik Institusi (pencarian, filter status & fasilitas fisik)
* `/institutions/[id]` — Detail Institusi (skor total, rincian skor per zona, daftar fasilitas, laporan publik terverifikasi + tombol *Upvote*, *Lapor*, *Bookmark*)
* `/login` & `/register` — Halaman Login, Registrasi Pengguna Umum, dan Pendaftaran Calon Auditor
* `/my-reports` — Riwayat & pelacakan status laporan milik `public_user`
* `/saved` — Daftar institusi tersimpan (*bookmark*) milik `public_user`
* `/dashboard/auditor` — Antrean laporan publik (urut konfirmasi terbanyak) & riwayat sesi audit
* `/dashboard/auditor/audit/new` & `/dashboard/auditor/audit/[id]` — Formulir **4-Step Smart Audit Checklist** + skor *real-time* + ekspor PDF/CSV
* `/dashboard/admin` — Dashboard Super Admin (verifikasi auditor `pending`, CRUD master institusi, kelola zona/indikator/bobot, moderasi laporan *spam*)

---

## 4. Roadmap Pengerjaan Bertahap (5 Fase)

Kerjakan **satu fase per sesi**. Setiap fase selesai, jalankan `npm run build` untuk memastikan tidak ada error TypeScript/Next.js, lalu lakukan `git commit`.

### Fase 1 — Pondasi Proyek, Database & Autentikasi
- [ ] Inisialisasi Next.js (App Router, TypeScript, Tailwind CSS) di folder proyek.
- [ ] Konversi seluruh 9 tabel dari `ERD-edutrax.dbml` ke `prisma/schema.prisma` (lengkap dengan relasi dan `@@unique`).
- [ ] Jalankan migrasi Prisma dan buat `prisma/seed.ts` berisi:
  - 3 akun bawaan: `admin@edutrax.id` (`super_admin`), `auditor@edutrax.id` (`auditor`, `active`), `user@edutrax.id` (`public_user`, `active`).
  - 4 zona fisik (`Akses Masuk & Parkir`, `Sirkulasi Internal`, `Toilet & Ruang Layanan`, `Penanda & Evakuasi`) beserta 3–4 indikator & bobot per zona.
  - 4–5 institusi contoh dengan 1–2 sesi audit `published` dan beberapa laporan publik contoh.
- [ ] Bangun sistem Auth (Login, Register `public_user`, Register `auditor` status `pending`, Logout) dan *middleware* proteksi rute RBAC.

### Fase 2 — Direktori Publik, Detail Institusi & *Auth Gate*
- [ ] Bangun Navbar responsif (menu sesuai role, tombol Login/Register atau profil).
- [ ] Bangun halaman `/` dengan fitur pencarian (nama/jenis/wilayah) dan filter (status kepatuhan & ketersediaan fasilitas).
- [ ] Bangun halaman `/institutions/[id]` yang menampilkan skor total, rincian per zona, fasilitas terpenuhi, dan daftar laporan publik terverifikasi.
- [ ] Implementasikan mekanisme **Auth Gate** (*redirect* ke `/login?callbackUrl=...` saat Guest menekan tombol interaksi).

### Fase 3 — Interaksi Pengguna Terdaftar (`public_user`)
- [ ] Bangun form **Lapor Kendala Fisik** (pilih zona, judul, detail lokasi gedung/lantai, deskripsi, *upload* foto bukti) dengan validasi Zod.
- [ ] Bangun fitur **Konfirmasi Laporan (*Upvote*)** dengan *toggle* 1x per akun dan pembaruan angka *real-time*.
- [ ] Bangun fitur **Simpan (*Bookmark*) Institusi** dan halaman `/saved`.
- [ ] Bangun halaman `/my-reports` untuk memantau progres status laporan (`menunggu` → `ditinjau` → `terjadwal` → `selesai` / `ditolak`).

### Fase 4 — Workspace Auditor & 4-Step Smart Audit Checklist
- [ ] Bangun `/dashboard/auditor` dengan antrean laporan publik yang bisa diurutkan berdasarkan **konfirmasi terbanyak**, zona, atau tanggal.
- [ ] Tambahkan aksi validasi laporan (`ditinjau`, `terjadwal`, atau `ditolak` + catatan alasan).
- [ ] Bangun formulir **4-Step Smart Audit Checklist** (Tahap 1 Setup & tautkan laporan, Tahap 2 Eksterior, Tahap 3 Sirkulasi & Sanitasi, Tahap 4 Penanda/Evakuasi & bukti foto).
- [ ] Implementasikan kalkulasi skor *real-time* di sisi klien & validasi akhir saat klik **Finalisasi & Publikasikan Audit**.
- [ ] Tambahkan fitur ekspor laporan resmi ke format **CSV** dan **PDF** (bisa menggunakan *print-friendly* PDF atau library ringan).

### Fase 5 — Dashboard Super Admin & *Finishing* Aksesibilitas
- [ ] Bangun `/dashboard/admin`:
  - Tab **Verifikasi Auditor**: setujui (`active`) atau tolak (`rejected`) akun auditor `pending`.
  - Tab **Master Institusi**: CRUD tambah, edit, dan nonaktifkan institusi.
  - Tab **Master Checklist**: CRUD zona bangunan, indikator pemeriksaan, dan bobot.
  - Tab **Moderasi Laporan**: arsipkan/hapus laporan *spam*.
- [ ] Tambahkan fitur **Multi-Bahasa (ID / EN)** via React Context pada elemen UI utama.
- [ ] Tambahkan tombol **Mode Kontras Tinggi (*High-Contrast*)** dan pastikan navigasi keyboard berfungsi baik.
- [ ] Uji seluruh alur dari Guest → User → Auditor → Super Admin dan pastikan `npm run build` sukses tanpa error.