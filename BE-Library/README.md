# BE-Library — Acuan Backend EduTrax

Folder ini berisi dokumentasi acuan backend berdasarkan implementasi yang dipakai di `apps/api`. Semua isi bersifat dokumentasi: tidak mengubah kode, schema, migration, atau database.

> Pekerjaan ini jangan sampai nge-block / ketergantungan dengan pekerjaan developer lain. Jika ada data yang diperlukan dari fitur lain, buat data dummy-nya dulu.

## Status dan cakupan

- Stack backend yang terdokumentasi: NestJS, Prisma, PostgreSQL, dan Zod, dengan pengujian Vitest.
- Database yang dipakai saat ini: PostgreSQL 17 (`apps/api/prisma/schema.prisma`).
- SQLite belum dipakai (menunggu jawaban dosen).
- Folder `FE-Library` dan seluruh perubahan frontend berada di luar cakupan dokumen ini.

## Daftar dokumen

| File | Isi |
| --- | --- |
| [nestjs.md](./nestjs.md) | Bootstrap, modul, controller, guard/otorisasi, validasi request, format error, unggah berkas, dan pengujian NestJS. |
| [prisma.md](./prisma.md) | Konfigurasi Prisma 7, `PrismaService`, konvensi schema, migration, transaksi, dan perintah kerja. |
| [zod.md](./zod.md) | Pola skema Zod dan `ZodValidationPipe` beserta format `fieldErrors`. |
| [postgresql.md](./postgresql.md) | PostgreSQL 17, koneksi, constraint/index khusus, dan zona waktu. |
| [desain-tabel.md](./desain-tabel.md) | Rancangan tabel dari `Documents/ERD/ERD-edutrax.md` dan `apps/api/prisma/schema.prisma`, termasuk catatan perbedaan keduanya. |

## Sumber acuan

- `apps/api/src/**` — implementasi module, controller, service, guard, pipe, dan schema.
- `apps/api/prisma/schema.prisma` dan `apps/api/prisma/migrations/**` — schema dan migration database.
- `apps/api/package.json`, `apps/api/tsconfig.json`, `apps/api/vitest.config.ts`, `apps/api/vitest.config.e2e.ts` — konfigurasi toolchain.
- `README.md` — gambaran produk, endpoint, dan perintah operasional.
- `Documents/ERD/ERD-edutrax.md` — rancangan ERD dan constraint.
- `Documents/PRD/README.md` — indeks PRD dan konteks fitur.
