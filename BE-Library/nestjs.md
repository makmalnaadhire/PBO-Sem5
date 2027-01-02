# NestJS di `apps/api`

Dokumen acuan pola NestJS yang dipakai di backend EduTrax. Sumber utama: `apps/api/src/**` dan `apps/api/package.json`.

## Versi dan konfigurasi dasar

| Komponen | Versi / nilai | Sumber |
| --- | --- | --- |
| NestJS | `^12.7.4` (`@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express`) | `apps/api/package.json` |
| Modul ESM | `"type": "module"`, target ES2023, module `nodenext` | `apps/api/package.json`, `apps/api/tsconfig.json` |
| Port API | `API_PORT` → `PORT` → default `3002` | `apps/api/src/main.ts` |
| CORS | Origin dari `WEB_ORIGIN` (dipisah koma), `credentials: true` | `apps/api/src/main.ts` |
| Throttler | Default `ttl: 60_000`, `limit: 10` | `apps/api/src/app.module.ts` |
| Validasi | Zod `^4.6.7` lewat `ZodValidationPipe` | `apps/api/src/common/zod-validation.pipe.ts` |

## Titik masuk dan bootstrap

- `apps/api/src/main.ts` memuat `dotenv/config`, membuat `NestFactory.create(AppModule)`, mengaktifkan CORS dan shutdown hooks, lalu mendengarkan port API.
- `apps/api/src/app.module.ts` adalah root module. Import yang terdaftar:
  `PrismaModule`, `AuthModule`, `AuditorModule`, `InstitutionsModule`, `MasterAuditModule`, `ModerationModule`, `ReportsModule`, `BookmarksModule`, `DirectoryModule`, `AuditsModule`, `AuditLogsModule`.
- `CsrfOriginGuard` dipasang global sebagai `APP_GUARD`.
- `MulterErrorFilter` dipasang global sebagai `APP_FILTER`.
- Tidak ada global prefix; path endpoint ditentukan langsung dari `@Controller(...)` tiap controller (contoh `@Controller('auth')`, `@Controller('admin/institutions')`).

## Struktur module

Pola yang dipakai konsisten:

```text
apps/api/src/<fitur>/
  <fitur>.module.ts
  <fitur>.controller.ts
  <fitur>.service.ts
  <fitur>.schemas.ts      # bila ada input request
```

- `src/common/` berisi komponen lintas fitur: `zod-validation.pipe.ts`, `csrf-origin.guard.ts`, `multer-error.filter.ts`.
- `src/auth/` berisi guard, decorator, tipe auth, session, password, dan credential storage.
- `src/prisma/` berisi `PrismaModule` dan `PrismaService`.
- `src/generated/prisma/` adalah hasil generate Prisma (di-ignore oleh git; jangan disunting manual).

## Pola controller

- Controller ditandai `@Controller('path')`; service di-inject lewat constructor.
- Guard keamanan dipasang berurutan, umumnya:
  `@UseGuards(AuthGuard, RolesGuard, ActiveAccountGuard)`.
- Peran dibatasi dengan `@Roles('admin')`, `@Roles('auditor')`, atau `@Roles('user')`; akun harus aktif lewat `@RequireActiveAccount()`.
- Auth pada request dibaca dengan `@CurrentAuth()` (`apps/api/src/auth/decorators/current-auth.decorator.ts`), yang mengembalikan `AuthContext`.
- Parameter UUID divalidasi dengan `ParseUUIDPipe`.
- Body/query divalidasi dengan `@Body(new ZodValidationPipe(skema))` atau `@Query(new ZodValidationPipe(skema))`.
- Endpoint `POST` yang bukan create default diberi `@HttpCode(HttpStatus.OK)` (contoh login, logout, upvote).
- Error domain dilempar sebagai exception Nest dengan objek `{ code, message, fieldErrors? }`, misalnya `BadRequestException`, `ForbiddenException`, `UnauthorizedException`.

## Autentikasi dan otorisasi

- Cookie sesi: `edutrax_session`, TTL 7 hari (`apps/api/src/auth/session.constants.ts`). Token opaque di-hash SHA-256 dan disimpan di tabel `sessions`.
- `AuthGuard` membaca cookie sesi, memanggil `AuthService.authenticateSession`, lalu mengisi `request.auth`.
- `RolesGuard` membaca metadata `@Roles(...)` dan menolak peran yang tidak sesuai dengan `403 FORBIDDEN_ROLE`.
- `ActiveAccountGuard` membaca `@RequireActiveAccount()` dan menolak akun yang belum aktif dengan `403 ACCOUNT_NOT_ACTIVE`.
- Tanpa sesi yang valid menghasilkan `401 UNAUTHENTICATED`.

## Keamanan request, validasi, dan format error

- `CsrfOriginGuard` (`src/common/csrf-origin.guard.ts`) memeriksa request mutasi (`POST`, `PUT`, `PATCH`, `DELETE`): Origin harus termasuk `WEB_ORIGIN`; request tanpa Origin ditolak bila `Sec-Fetch-Site: cross-site`. Pelanggaran → `403 CSRF_ORIGIN_BLOCKED`.
- `ZodValidationPipe` (`src/common/zod-validation.pipe.ts`):
  - memanggil `safeParse`;
  - mengumpulkan isu per field dengan kunci `issue.path.join('.')`, atau `form` bila path kosong;
  - melempar `400` dengan body:

```json
{
  "code": "VALIDATION_ERROR",
  "message": "Periksa kembali data yang dikirim.",
  "fieldErrors": {
    "email": ["Format email tidak valid."]
  }
}
```

- `MulterErrorFilter` (`src/common/multer-error.filter.ts`) memetakan `LIMIT_FILE_SIZE` ke `413`, error unggahan lain ke `400`, dengan `code: "UPLOAD_REJECTED"` dan `fieldErrors` pada nama field berkas.
- Throttling: `ThrottlerModule` dikonfigurasi global (10 request per 60 detik), sedangkan `ThrottlerGuard` dipasang eksplisit pada endpoint registrasi/login dan pembuatan laporan.

## Unggah berkas

- Memakai `FilesInterceptor` dari `@nestjs/platform-express` dengan `memoryStorage()`.
- Field kredensial: `credential`; maksimal 3 berkas, masing-masing maksimal 5 MB (`MAX_CREDENTIAL_FILES`, `MAX_CREDENTIAL_BYTES` di `src/auth/credential-storage.service.ts`).
- Field foto laporan: `photos`; maksimal 5 berkas, masing-masing maksimal 5 MB (`MAX_REPORT_MEDIA_FILES`, `MAX_REPORT_MEDIA_BYTES` di `src/reports/report-media-storage.service.ts`).
- Service validasi tetap memeriksa jumlah, tipe MIME, dan ukuran berkas; pelanggaran menghasilkan error validasi yang dapat dibaca di `fieldErrors`.

## Pengujian, lint, dan perintah

Dari `apps/api/package.json`:

| Perintah | Fungsi |
| --- | --- |
| `pnpm test` | Unit test Vitest (`**/*.spec.ts`). |
| `pnpm test:e2e` | E2E Vitest (`**/*.e2e-spec.ts`, `fileParallelism: false`). |
| `pnpm lint` | `oxlint --type-aware src/ test/`. |
| `pnpm build` | `nest build`. |
| `pnpm dev` / `pnpm start` | Jalankan API NestJS. |

Dari root repo, pakai filter workspace, misalnya `pnpm --filter @edutrax/api test` atau `pnpm --filter @edutrax/api lint`.

## Konvensi kode

- Semua import relatif di `apps/api/src` memakai suffix `.js` (ESM).
- Tipe DTO berasal dari `z.infer<typeof skema>` dan diekspor dari `*.schemas.ts`.
- `PrismaService` di-inject ke service; akses data memakai `select` eksplisit dan transaksi `$transaction` bila ada beberapa write terkait (lihat [prisma.md](./prisma.md)).
- Format kode memakai Prettier (`pnpm format`) dan lint `oxlint`.

## Rujukan file

- `apps/api/src/main.ts`, `apps/api/src/app.module.ts`
- `apps/api/src/common/zod-validation.pipe.ts`, `csrf-origin.guard.ts`, `multer-error.filter.ts`
- `apps/api/src/auth/guards/*`, `apps/api/src/auth/decorators/*`
- `apps/api/src/auth/auth.controller.ts`, `apps/api/src/reports/reports.controller.ts`
- `apps/api/package.json`, `apps/api/vitest.config.ts`, `apps/api/vitest.config.e2e.ts`
