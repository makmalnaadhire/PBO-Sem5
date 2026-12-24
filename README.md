# EduTrax

Monorepo EduTrax: platform pelaporan dan audit aksesibilitas institusi dan fasilitas publik di Kota Balikpapan, dibangun dengan Next.js, NestJS, dan PostgreSQL + Prisma.

## Ruang Lingkup

- **Wilayah layanan:** Kota Balikpapan.
- **Objek yang dicatat:** institusi, instansi layanan, dan fasilitas publik di Kota Balikpapan, seperti kantor pelayanan, puskesmas, sekolah, perpustakaan, dan ruang publik.
- **Alur utama:** warga melaporkan kendala aksesibilitas, auditor terverifikasi meninjaunya, lalu publik membaca skor dan laporan resmi.
- **Identitas wilayah:** header dan footer web selalu menampilkan Kota Balikpapan.

## Stack

| Bagian | Folder | Teknologi | Port |
| --- | --- | --- | --- |
| Web | `apps/web` | Next.js 16.5.3, React 19.3.1, Tailwind CSS 4 | `3001` |
| API | `apps/api` | NestJS 12, Prisma 7.10.1, Zod, Throttler | `3002` |
| Database | `compose.yaml` | PostgreSQL 17 (Docker) | `5433` (host) |

## Prasyarat

- Node.js 20.19+
- pnpm 12.4.2
- Docker Desktop untuk PostgreSQL lokal

## Menjalankan

```bash
pnpm install
# jika apps/api/.env belum ada:
cp apps/api/.env.example apps/api/.env
# jika apps/web/.env belum ada:
cp apps/web/.env.example apps/web/.env

pnpm db:up
pnpm db:migrate:deploy
pnpm db:generate
pnpm db:seed
pnpm seed:demo
pnpm dev
```

`pnpm dev` menjalankan web di `http://localhost:3001` dan API di `http://localhost:3002` secara paralel. Web mem-proxy request `/api/*` ke API memakai `API_INTERNAL_URL`.

Akun admin seed untuk pengembangan membaca `SEED_ADMIN_EMAIL` dan `SEED_ADMIN_PASSWORD` dari `apps/api/.env`. Nilai awal di `.env.example` hanya untuk lokal; ganti sebelum deploy.

`pnpm seed:demo` dijalankan **setelah** `pnpm db:seed` dan dapat diulang tanpa membuat duplikat. Perintah ini mengisi institusi fiktif berdeskripsi "Data contoh", laporan dengan berbagai status, foto bukti buatan, akun `auditor.afiliasi@edutrax.local` (terafiliasi Taman Baca Contoh Damai) dan `monitor@edutrax.local`; kata sandi kedua auditor mengikuti `SEED_AUDITOR_PASSWORD` (default pengembangan ada di `.env.example`).

## Autentikasi PRD-01

- **Pengguna:** registrasi publik dengan nama, email unik, kata sandi minimal 8 karakter. Akun langsung aktif dan sesi dibuat otomatis.
- **Auditor:** registrasi multipart dengan dokumen kredensial PDF, JPEG, PNG, atau WebP maksimal 5 MB dan institusi asal opsional. Status awal `pending`; hanya auditor `active` yang lolos guard `/auditor/me`.
- **Admin:** hanya akun hasil seed; tidak ada registrasi admin publik.
- **Sesi:** token acak opaque disimpan sebagai hash SHA-256 di tabel `sessions`; cookie `edutrax_session` bersifat HttpOnly, SameSite=Lax, dan Secure saat production. Logout menghapus baris sesi sehingga cookie lama langsung ditolak.
- **Keamanan:** kata sandi memakai scrypt, pesan login gagal generik, rate limit 10 request per menit per IP pada endpoint registrasi/login, dan pengecekan Origin untuk request mutasi.
- **Auth gate:** parameter `next` hanya diterima jika path internal; URL eksternal diabaikan dan pengguna diarahkan ke beranda perannya.
- **Kredensial:** file disimpan privat di `apps/api/storage/credentials` (di-ignore), tidak pernah diekspos sebagai URL publik.

### Direktori, Pelaporan, Upvote, Bookmark, dan Pemantauan (PRD-02–PRD-06)

- Publik dapat mencari institusi aktif Kota Balikpapan di `/` dan membuka `/institusi/[slug]` tanpa login. Halaman detail menampilkan skor zona yang sudah `published`, ringkasan laporan komunitas tanpa identitas pelapor atau foto mentah, serta tautan `/laporan/[id]` untuk laporan resmi yang sudah terbit.
- Guest yang menekan lapor, upvote, atau bookmark diarahkan ke `/masuk` dengan parameter `next` internal, lalu kembali ke halaman asal setelah login.
- Pengguna terdaftar melapor lewat `/lapor` dengan institusi aktif, deskripsi, lokasi detail, dan 1–5 foto JPEG/PNG/WebP maksimal 5 MB per foto. Bukti mentah hanya dapat diakses pelapor, auditor yang ditugaskan, dan admin.
- Upvote adalah toggle untuk laporan berstatus `submitted`, bukan laporan sendiri, dan ditutup setelah laporan ditugaskan. Bookmark adalah toggle institusi yang dapat dikelola di `/bookmark`; bookmark institusi nonaktif ditandai tidak tersedia.
- `/laporan-saya` dan `/laporan-saya/[id]` menampilkan laporan milik pengguna, status terkini, riwayat status, alasan penolakan atau moderasi, bukti foto milik pelapor, dan tautan laporan resmi saat sudah `published` tanpa data internal auditor.

### Verifikasi Auditor (PRD-07)

- Admin memeriksa pengajuan auditor di `/admin/auditor`: menyaring status, membuka dokumen kredensial privat (setiap pembukaan tercatat di `audit_logs`), menetapkan institusi asal atau status independen, lalu mengaktifkan atau menolak dengan alasan wajib.
- Hanya auditor `active` yang tersedia sebagai kandidat lead/monitor pada penugasan. Auditor pending atau ditolak tidak dapat membuka area auditor.

### Penugasan Audit (PRD-08)

- Admin melihat antrean laporan `submitted` di `/admin/penugasan`, terurut upvote terbanyak lalu pengajuan paling lama, dan memilih lead auditor aktif.
- Self-audit terdeteksi saat institusi asal lead sama dengan institusi laporan. Sistem mewajibkan monitor eksternal aktif yang berbeda dari lead dan tidak terafiliasi dengan institusi audit; auditor independen (`home_institution_id = null`) diterima sebagai monitor eksternal.
- Penugasan berjalan atomik: status laporan menjadi `assigned`, upvote ditutup, riwayat dan audit log tercatat, dan tugas muncul di daftar lead serta monitor. Daftar penugasan tersimpan menampilkan status laporan dan tautan ekspor resmi bagi laporan yang sudah terbit.

### Pelaksanaan Audit, Monitoring, Skor, dan Ekspor (PRD-09–PRD-11)

- `/auditor/tugas` hanya menampilkan penugasan milik auditor aktif yang login, terurut prioritas upvote lalu waktu penugasan. `/auditor/tugas/[id]` membatasi akses ke lead/monitor yang ditugaskan; laporan arsip mencabut akses bukti dan tugas.
- Lead maju dari `assigned` → `in_review` → `in_audit` atau menolak dengan alasan wajib, lalu mengisi Tahap 1–4 sesuai template audit yang terkunci pada penugasan. Monitor selalu read-only atas temuan lead, dapat menambah catatan, dan menjadi gate keputusan saat `pending_monitor`.
- Monitor menolak → `revision_required`; alasan dan waktu revisi ditampilkan kepada lead dan monitor yang ditugaskan, tetapi disaring dari API pelapor dan publik. Lead memperbaiki tahap lalu mengirim ulang ke monitor.
- Menyimpan tahap tidak menerbitkan skor. Tanpa monitor, lead meninjau ringkasan lalu menekan Terbitkan dan mengonfirmasi. Dengan monitor, monitor harus menyetujui lalu mengonfirmasi penerbitan. Konfirmasi menghasilkan snapshot skor immutable, menampilkan skor di direktori publik, dan membuka unduhan PDF/CSV resmi bagi lead, monitor, dan admin. Tombol Batal tidak mengubah data.
- Ekspor resmi memakai snapshot terbit, memuat tanggal publikasi dan tanggal audit (penyimpanan tahap terakhir) dalam WITA, tidak memuat identitas pelapor atau bukti mentah, dicatat di `audit_logs` dan `export_logs`, serta ditolak sebelum publikasi atau untuk aktor yang tidak berwenang.

### Master Institusi (PRD-12)

- Admin mengelola institusi lewat `/admin/institusi`: daftar dengan pencarian dan filter status, tambah, ubah, serta nonaktifkan/aktifkan.
- Institusi aktif tampil di `GET /institutions/active-options`. Institusi nonaktif tidak tampil di pilihan publik, tetapi record dan data historisnya tetap tersimpan.
- Slug dibentuk dari nama, dapat diubah manual, dan harus unik. Nama institusi juga dicek duplikat tanpa membedakan huruf besar/kecil.
- Semua aksi admin berjalan dalam transaksi dengan `audit_logs`. Non-admin mendapat `403`; tanpa sesi mendapat `401`.
- Field kota dikunci ke `Balikpapan`: input admin read-only, dan server menolak nilai kota lain (variasi `Kota Balikpapan` dinormalkan).
- Validasi field memakai Zod di server: nama, slug, alamat/lokasi, kota, dan deskripsi singkat wajib valid.

### Master Audit (PRD-13)

- Admin mengelola zona dan indikator lewat `/admin/master-audit`: tambah, ubah, serta aktifkan/nonaktifkan tanpa menghapus data historis.
- Hanya zona dan indikator aktif yang masuk template baru. Setiap indikator aktif wajib punya bobot angka tidak negatif dan total bobot lebih dari 0.
- Admin menyimpan draft template lalu menerbitkannya. Penerbitan mengarsipkan versi aktif sebelumnya; hanya ada satu versi aktif dan satu draft terbuka.
- Setiap baris template menyimpan snapshot nama/urutan zona dan indikator beserta bobot, sehingga perubahan master tidak mengubah versi lama yang dipakai audit berjalan.
- Auditor aktif membaca template aktif lewat `/auditor/master-audit` dan `GET /auditor/master-audit` tanpa akses ubah; role lain mendapat `403`.
- Perubahan zona, indikator, draft, dan penerbitan versi tercatat di `audit_logs`.

### Audit Log (LOG-01)

- Semua aksi penting dicatat di `audit_logs` dengan aktor, waktu, aksi, dan entitas: registrasi/login, verifikasi auditor dan pembukaan kredensial (admin maupun pemilik), perubahan institusi dan master audit, pembuatan laporan, penugasan, tinjau bukti, penyimpanan tahap, catatan/keputusan monitor, publikasi, ekspor, serta moderasi.
- `/admin/audit-log` tersedia untuk admin dengan filter aksi dan tanggal serta pagination. `/auditor/aktivitas` menampilkan hanya aktivitas auditor yang login; pembatasan diterapkan di server. Pengguna biasa mendapat `403`, tamu `401`.
- Audit log hanya baca. Respons API tidak mengembalikan metadata sensitif seperti kata sandi, token, atau identitas pelapor.
- `GET /audit-logs` menerima `page`, `pageSize`, `action`, `from`, dan `to`; filter tanggal mengikuti hari kalender WITA (`Asia/Makassar`).

### Moderasi Laporan (PRD-14)

- Admin mengelola moderasi lewat `/admin/moderasi`: daftar laporan non-archived dengan pencarian dan filter status.
- Hanya laporan berstatus `submitted`, `assigned`, `in_review`, `in_audit`, `pending_monitor`, atau `revision_required` yang dapat diarsipkan.
- Alasan moderasi wajib diisi; tanpa alasan server menolak dengan `400`.
- Pengarsipan berjalan atomik: status menjadi `archived`, `archived_at` terisi, `moderation_actions` dan `report_status_history` dibuat, serta `audit_logs` mencatat `report.archived` dengan alasan.
- Laporan `published`, `rejected`, dan `archived` ditolak dengan `409 REPORT_NOT_MODERATABLE`.
- Laporan `archived` tidak muncul di antrean moderasi dan tidak dapat dipulihkan di MVP.

### Endpoint API

| Method | Path | Akses |
| --- | --- | --- |
| `POST` | `/auth/register` | Publik, JSON |
| `POST` | `/auth/register/auditor` | Publik, multipart `credential` |
| `POST` | `/auth/login` | Publik, JSON |
| `POST` | `/auth/logout` | Publik, menghapus sesi bila cookie ada |
| `GET` | `/auth/me` | Sesi aktif; status auditor pending/rejected tetap boleh melihat profil |
| `GET` | `/auditor/me` | Auditor dengan status `active`; selain itu `403` |
| `GET` | `/institutions/active-options` | Publik, opsi institusi aktif |
| `GET` | `/admin/institutions` | Admin, daftar institusi |
| `GET` | `/admin/institutions/:id` | Admin, detail institusi |
| `POST` | `/admin/institutions` | Admin, membuat institusi |
| `PATCH` | `/admin/institutions/:id` | Admin, memperbarui field atau status aktif |
| `GET` | `/admin/master-audit` | Admin, ringkasan zona, indikator, versi aktif/draft, dan riwayat |
| `POST` | `/admin/master-audit/zones` | Admin, membuat zona |
| `PATCH` | `/admin/master-audit/zones/:id` | Admin, memperbarui atau menonaktifkan zona |
| `POST` | `/admin/master-audit/zones/:zoneId/indicators` | Admin, membuat indikator dalam zona |
| `PATCH` | `/admin/master-audit/indicators/:id` | Admin, memperbarui atau menonaktifkan indikator |
| `PUT` | `/admin/master-audit/draft` | Admin, menyimpan draft template dan bobot |
| `POST` | `/admin/master-audit/draft/publish` | Admin, menerbitkan draft sebagai versi aktif |
| `GET` | `/auditor/master-audit` | Auditor aktif, template aktif read-only |
| `GET` | `/admin/moderation/reports` | Admin, daftar laporan non-arsip; filter `status` dan `q` |
| `POST` | `/admin/moderation/reports/:id/archive` | Admin, mengarsipkan laporan dengan alasan wajib |
| `GET` | `/directory/institutions` | Publik, direktori institusi aktif dengan filter `q` |
| `GET` | `/directory/institutions/:slug` | Publik, detail institusi, skor terbit, laporan publik, status bookmark viewer |
| `POST` | `/reports` | Pengguna aktif, multipart laporan dengan foto bukti |
| `POST` | `/reports/:id/upvote` | Pengguna aktif, toggle upvote laporan `submitted` |
| `GET` | `/reports/published/:id` | Publik, laporan resmi dari snapshot terbit |
| `GET` | `/me/reports` | Pengguna aktif, daftar laporan milik sendiri |
| `GET` | `/me/reports/:id` | Pengguna aktif, detail laporan, riwayat status, dan media milik sendiri |
| `GET` | `/me/bookmarks` | Pengguna aktif, daftar bookmark institusi |
| `POST` | `/institutions/:id/bookmark` | Pengguna aktif, toggle bookmark institusi |
| `GET` | `/admin/auditors` | Admin, daftar pengajuan auditor dengan filter `status` |
| `PATCH` | `/admin/auditors/:userId/verification` | Admin, aktifkan atau tolak pengajuan auditor dan atur institusi asal |
| `GET` | `/admin/auditors/:userId/credentials/:credentialId` | Admin, buka kredensial privat dengan audit log |
| `GET` | `/admin/audits` | Admin, antrean laporan `submitted`, auditor aktif, template aktif, dan penugasan tersimpan |
| `POST` | `/admin/audits/assign` | Admin, tugaskan lead dan monitor eksternal bila self-audit |
| `GET` | `/auditor/tasks` | Auditor aktif, daftar tugas yang ditugaskan |
| `GET` | `/auditor/tasks/:id` | Auditor aktif yang ditugaskan, detail tugas, template, tahap, catatan, skor, dan URL ekspor |
| `POST` | `/auditor/tasks/:id/review` | Lead, mulai tinjau, valid, atau tolak laporan dengan alasan wajib |
| `PUT` | `/auditor/tasks/:id/stages/:stage` | Lead, simpan tahap audit sesuai template tanpa menerbitkan skor |
| `POST` | `/auditor/tasks/:id/publish` | Lead tanpa monitor, terbitkan skor secara eksplisit setelah semua tahap berindikator selesai |
| `POST` | `/auditor/tasks/:id/resubmit` | Lead, kirim ulang revisi ke monitor |
| `POST` | `/auditor/tasks/:id/notes` | Monitor, tambah catatan monitoring |
| `POST` | `/auditor/tasks/:id/monitor-decision` | Monitor, setujui publikasi atau minta revisi dengan alasan wajib |
| `GET` | `/audits/:id/export` | Lead/monitor yang ditugaskan atau admin, PDF/CSV laporan resmi terbit dengan tanggal publikasi dan tanggal audit WITA |
| `GET` | `/audit-logs` | Admin melihat semua catatan; auditor aktif hanya aktivitas sendiri; pengguna `403`; tamu `401` |

### Halaman Web

| Path | Fungsi |
| --- | --- |
| `/` | Beranda publik |
| `/masuk` | Login semua role, menerima `next` internal |
| `/daftar` | Registrasi pengguna |
| `/daftar-auditor` | Registrasi auditor dan unggah kredensial |
| `/auditor/status` | Status pengajuan auditor (pending, ditolak, aktif) |
| `/akun` | Area pengguna |
| `/auditor` | Area auditor, hanya untuk auditor aktif |
| `/admin` | Panel admin |
| `/admin/institusi` | Daftar, filter, aktivasi, dan nonaktivasi institusi |
| `/admin/institusi/baru` | Form tambah institusi |
| `/admin/institusi/[id]` | Form ubah institusi |
| `/admin/master-audit` | Kelola zona, indikator, bobot, draft, dan versi template |
| `/auditor/master-audit` | Baca template master audit aktif |
| `/admin/moderasi` | Antrean moderasi laporan, filter, dan arsip beralasan |
| `/institusi/[slug]` | Detail institusi publik, skor terbit, laporan komunitas, upvote, dan bookmark |
| `/laporan/[id]` | Laporan resmi terbit berbasis snapshot skor |
| `/lapor` | Form lapor kendala pengguna dengan unggah foto bukti |
| `/laporan-saya` | Daftar laporan milik pengguna dan status terkini |
| `/laporan-saya/[id]` | Detail laporan pengguna, bukti foto, riwayat status, dan tautan laporan resmi |
| `/bookmark` | Daftar bookmark institusi milik pengguna |
| `/admin/auditor` | Verifikasi pengajuan auditor, kredensial, institusi asal, aktifkan atau tolak |
| `/admin/penugasan` | Antrean penugasan, pemilihan lead/monitor, penugasan tersimpan, ekspor admin |
| `/auditor/tugas` | Daftar tugas audit milik auditor yang login |
| `/auditor/tugas/[id]` | Tinjau bukti, Tahap 1–4, alasan revisi, catatan/keputusan monitor, skor terbit, unduh PDF/CSV |
| `/admin/audit-log` | Audit log semua aktivitas, filter aksi/tanggal, pagination, baca saja |
| `/auditor/aktivitas` | Aktivitas audit milik auditor sendiri, filter aksi/tanggal, baca saja |

Arah desain dan token tema ada di [DESIGN.md](./DESIGN.md).

## Environment

| Variable | Lokasi | Fungsi |
| --- | --- | --- |
| `DATABASE_URL` | `apps/api/.env` | Koneksi PostgreSQL lokal |
| `API_PORT` | `apps/api/.env` | Port API, default `3002` |
| `WEB_ORIGIN` | `apps/api/.env` | Origin web yang diizinkan CORS/CSRF |
| `STORAGE_DIR` | `apps/api/.env` | Folder privat kredensial, default `storage` |
| `SEED_ADMIN_NAME` | `apps/api/.env` | Nama admin seed |
| `SEED_ADMIN_EMAIL` | `apps/api/.env` | Email admin seed |
| `SEED_ADMIN_PASSWORD` | `apps/api/.env` | Kata sandi admin seed |
| `SEED_USER_*` | `apps/api/.env` | Nama, email, dan kata sandi pengguna demo lokal (opsional) |
| `SEED_AUDITOR_*` | `apps/api/.env` | Nama, email, dan kata sandi auditor aktif demo lokal (opsional) |
| `API_INTERNAL_URL` | `apps/web/.env` | Tujuan rewrite `/api/*`, default `http://127.0.0.1:3002` |

## Database

- PostgreSQL berjalan di Docker Compose (`compose.yaml`) pada `127.0.0.1:5433`; port `5433` dipakai agar tidak bentrok dengan PostgreSQL lokal di `5432`.
- Kredensial development ada di `.env.example` dan `compose.yaml`; jangan dipakai untuk production.
- Schema Prisma: `apps/api/prisma/schema.prisma`.
- Konfigurasi Prisma: `apps/api/prisma7.config.ts`.
- Generated client: `apps/api/src/generated/prisma` (tidak di-commit).
- Koneksi API ke PostgreSQL memakai `@prisma/adapter-pg` melalui `PrismaService`.
- Migrasi: `20261222170223_init_auth` (auth, institusi, sesi, audit log), `20261223050628_add_master_audit` (zona, indikator, versi template, bobot), dan `20261223053223_add_report_moderation` (laporan, riwayat status, aksi moderasi).
- Constraint khusus master audit: `weights.weight >= 0` dan indeks unik parsial yang membatasi satu versi `active` serta satu versi `draft`.
- Constraint khusus moderasi: `reports.status = 'rejected'` wajib punya `rejection_reason`, `reports.status = 'archived'` wajib punya `archived_at`, `upvote_count >= 0`, dan alasan `moderation_actions` tidak boleh kosong.

### Reset dan seed database lokal

> **Perhatian:** reset bersifat destruktif dan menghapus seluruh data pada volume PostgreSQL Docker Compose (`edutrax_pgdata`). Hanya jalankan pada database pengembangan yang boleh dikosongkan. Perintah reset tidak dijalankan otomatis oleh dokumentasi ini.

```bash
# RESET database pengembangan (destruktif; jangan dijalankan bila data harus dipertahankan)
pnpm db:reset

# Terapkan migrasi dan siapkan data
pnpm db:migrate:deploy
pnpm db:generate
pnpm db:seed
pnpm seed:demo
```

Urutan seed: `pnpm db:seed` membuat akun demo serta zona/indikator/template aktif; `pnpm seed:demo` membuat data contoh dan memakai akun demo yang ada. `pnpm seed:demo` idempoten: menjalankannya berulang tidak membuat institusi, laporan, media, atau snapshot duplikat. Jangan jalankan `pnpm db:reset` pada database utama tanpa izin.

Setelah mengubah schema:

```bash
pnpm --filter @edutrax/api exec prisma migrate dev --name nama_migrasi
pnpm db:generate
```

## Scripts

| Script | Fungsi |
| --- | --- |
| `pnpm dev` | Jalankan web dan API bersamaan |
| `pnpm dev:web` | Jalankan Next.js saja |
| `pnpm dev:api` | Jalankan NestJS saja |
| `pnpm build` | Build web lalu API |
| `pnpm lint` | Lint web lalu API |
| `pnpm test` | Jalankan unit test dan e2e test API |
| `pnpm db:up` | Jalankan container PostgreSQL |
| `pnpm db:down` | Hentikan container PostgreSQL |
| `pnpm db:logs` | Lihat log PostgreSQL |
| `pnpm db:generate` | Generate Prisma Client |
| `pnpm db:migrate` | Jalankan `prisma migrate dev` untuk membuat migrasi baru |
| `pnpm db:migrate:deploy` | Terapkan migrasi yang sudah ada |
| `pnpm db:seed` | Seed akun demo (admin, pengguna, auditor) dan master audit |
| `pnpm seed:demo` | Seed data demo setelah `pnpm db:seed` (idempoten) |
| `pnpm db:seed:demo` | Alias `pnpm seed:demo` |
| `pnpm db:reset` | **Destruktif:** hapus volume PostgreSQL Compose lalu hidupkan ulang container |
| `pnpm db:studio` | Buka Prisma Studio |
