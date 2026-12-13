@AGENTS.md

# EduTrax — Konteks Proyek untuk Claude Code

Balas dan tulis komentar/commit dalam Bahasa Indonesia kecuali diminta lain.

## Ringkasan
- **EduTrax**: platform audit & transparansi aksesibilitas **infrastruktur fisik** (bangunan/fasilitas), bukan audit web/digital.
- Proyek full-stack mata kuliah, dibangun dari nol. Terpisah dari skripsi.
- **Studi kasus**: Universitas Mulia Balikpapan (Jl. Letjen Zaini Azhar Maulani No. 9, Damai Bahagia, Balikpapan Selatan).
- Tabel `institutions` dipertahankan (agar ERD & BPMN tetap valid), tetapi di UI ditampilkan sebagai **Gedung Kampus**.

### 4 Gedung (fakta lapangan — semua bertingkat, TIDAK ada lift, akses vertikal hanya tangga)
Indikator lift/akses vertikal pada audit published bernilai `tidak_memenuhi`.
1. **FIKOM** — 4 lantai (Main Office & FIKOM)
2. **FEB** — 2 lantai
3. **ChengHo** — 3 lantai (2 lantai aktif, lantai 3 kosong tanpa fasilitas)
4. **Teknik** — 3 lantai, sengaja berstatus **Belum Diaudit** untuk demo pembuatan audit baru. Jangan buat audit seed untuk gedung ini.

## Dokumen acuan (`docs/`) — JANGAN dihapus atau ditimpa
- `docs/prd_edutrax.md` — PRD (FR-01 s.d. FR-18 + 2 non-fungsional UI)
- `docs/ERD-edutrax.dbml` — skema 9 entitas (acuan `prisma/schema.prisma`)
- `docs/plan.md` — blueprint teknis Fase 1–5
Baca dokumen terkait sebelum mengubah fitur atau skema.

## Tech stack
Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Prisma 6 + SQLite · Zod 4 · jose (JWT di cookie HTTP-only) · bcryptjs

## Aturan teknis penting
- **Next.js versi ini berbeda dari data latihanmu** (lihat AGENTS.md). Cek `node_modules/next/dist/docs/` sebelum memakai API Next.js yang tidak yakin.
- **`proxy.ts` menggantikan `middleware.ts`.** Jangan membuat `middleware.ts`. Proteksi rute di `proxy.ts`, lalu role **selalu dicek ulang di server** lewat `lib/dal.ts`.
- **Cache Components aktif**: pembacaan cookie/sesi harus berada di dalam `<Suspense>`.
- **Skor audit terpusat di `lib/scoring.ts`** — dipakai seed, pratinjau real-time di client, dan publikasi di server. Jangan menduplikasi rumus.
- Publikasi audit bersifat **transaksional**: perbarui skor & status kepatuhan gedung, dan tutup laporan publik yang tertaut ke `selesai`.
- Teks UI dwibahasa **ID | EN** lewat `lib/localization.ts` / `lib/labels.ts`. Setiap teks baru harus punya kedua versi.
- Pertahankan aksesibilitas: mode Kontras Tinggi, skip link, focus ring, dialog dengan `role="dialog"` + Esc/klik luar.
- Unggahan foto: JPG/PNG/WebP, maks. 5 MB (lihat `lib/image-storage.ts`).

## Environment Windows — WAJIB
Mesin ini punya `NODE_ENV=production` secara global.
- Pasang paket: `npm install --include=dev <paket>`
- Selalu kosongkan NODE_ENV **dalam perintah yang sama** sebelum menjalankan npm (PowerShell):
  - `$env:NODE_ENV=""; npm run dev`
  - `$env:NODE_ENV=""; npm run build`
  - `$env:NODE_ENV=""; npm run lint`
- Seed ulang DB: `$env:NODE_ENV=""; npm run db:seed`
- App lokal: http://localhost:3000

## Git
- Diabaikan: `.env`, `*.db`, `*.db-journal`, `*.db-wal`, `*.db-shm`, file unggahan tes (folder unggahan dijaga dengan `.gitkeep`).
- **Jangan commit perubahan `.commandcode/settings.json`.**
- Blok di `AGENTS.md` ditulis ulang otomatis oleh `next dev`; boleh ikut di-commit.
- Commit kecil per langkah. Jangan push tanpa diminta.

## Skema database (9 entitas, enum Prisma disimpan sebagai teks)
1. `users` — role: `super_admin` / `auditor` / `public_user`; status_akun: `pending` / `active` / `rejected` / `nonaktif`
2. `institutions` — gedung; `skor_terakhir`, `status_kepatuhan`, `status_aktif`
3. `saved_institutions` — bookmark (unik: user + institution)
4. `audit_zones` — `bobot_zona`, `urutan_tahap` (4 tahap checklist)
5. `checklist_indicators` — `bobot_indikator`, `status_aktif`
6. `audits` — status_audit: `draft` / `published`
7. `audit_responses` — status_nilai: `memenuhi` / `sebagian` / `tidak_memenuhi` / `na` (unik: audit + indicator)
8. `public_reports` — status_laporan: `menunggu` / `ditinjau` / `terjadwal` / `selesai` / `ditolak` / `arsip`; `id_audit` nullable
9. `report_confirmations` — upvote 1x per akun (unik: report + user)

## Akun seed (password: `password123`)
- Super Admin: `admin@edutrax.id`
- Auditor aktif: `auditor@edutrax.id`
- Auditor pending: `auditor.baru@edutrax.id` (untuk tes verifikasi admin)
- Publik: `user@edutrax.id`, `user2@edutrax.id`

## Progres
Fase 1–5 di `docs/plan.md` **sudah selesai & di-commit**: auth + RBAC, direktori publik + detail + Auth Gate, interaksi public_user (lapor, upvote, bookmark, /my-reports, /saved), workspace auditor (antrean laporan, 4-Step Smart Audit Checklist, publikasi, ekspor CSV/PDF), dashboard admin (CRUD gedung, master zona/indikator dengan total bobot 100%, verifikasi auditor, moderasi spam), ID | EN, Kontras Tinggi, navigasi keyboard, dan pemetaan ke 4 gedung Universitas Mulia.

## Langkah berikutnya (sebelum demo)
1. Periksa & bereskan badge **"2 Issues"** di dev overlay Next.js (terlihat di `/login`).
2. Verifikasi terjemahan ID | EN dan nama ringkas 4 gedung (FIKOM, FEB, ChengHo, Teknik) di semua halaman.
3. Uji end-to-end skenario demo:
   - Guest: lihat 4 gedung & detail, terhalang Auth Gate saat interaksi.
   - public_user: lapor kendala + foto, upvote, bookmark, cek `/my-reports` & `/saved`, modal konfirmasi Keluar.
   - auditor: tinjau antrean, buat audit baru untuk **Teknik** lewat 4-Step Checklist, publikasikan, cek skor di beranda, unduh CSV/PDF.
   - super_admin: setujui `auditor.baru@edutrax.id`, CRUD gedung, bobot zona/indikator, moderasi spam, toggle ID/EN & Kontras Tinggi.
4. `$env:NODE_ENV=""; npm run build` harus nol error → cek `git status` → push jika diminta.
