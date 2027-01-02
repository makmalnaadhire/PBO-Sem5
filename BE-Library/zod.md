# Zod di `apps/api`

Dokumen acuan validasi request dengan Zod 4 di backend EduTrax. Sumber utama: file `*.schemas.ts`, `apps/api/src/common/zod-validation.pipe.ts`, dan controller.

## Versi dan lokasi skema

- Zod: `^4.6.7` (`apps/api/package.json`).
- Tidak memakai `class-validator`; validasi request memakai skema Zod dan `ZodValidationPipe`.
- Skema diletakkan berdampingan dengan modulnya:

| File | Contoh skema |
| --- | --- |
| `apps/api/src/auth/auth.schemas.ts` | `registerUserSchema`, `registerAuditorSchema`, `loginSchema` |
| `apps/api/src/institutions/institution.schemas.ts` | `createInstitutionSchema`, `updateInstitutionSchema` |
| `apps/api/src/master-audit/master-audit.schemas.ts` | skema zona, indikator, bobot, draft |
| `apps/api/src/moderation/moderation.schemas.ts` | filter status dan arsip laporan |
| `apps/api/src/audits/audit.schemas.ts` | aksi tinjau, tahap, catatan, keputusan monitor |
| `apps/api/src/audit-logs/audit-logs.schemas.ts` | query audit log (`page`, `pageSize`, `action`, `from`, `to`) |
| `apps/api/src/auditor/auditor-verification.schemas.ts` | verifikasi auditor |
| `apps/api/src/reports/report.schemas.ts` | pembuatan laporan |
| `apps/api/src/directory/directory.schemas.ts` | query pencarian direktori |

## Pola yang dipakai

- **String:** `.trim()`, `.min(n, pesan)`, `.max(n, pesan)`, `.toLowerCase()`, `.regex(...)`, pesan berbahasa Indonesia.
- **UUID:** validasi dengan regex UUID saat field berupa string (misalnya `homeInstitutionId`, `institutionId`, `indicatorId`).
- **Enum:** `z.enum([...])` untuk nilai tertutup (aksi review, keputusan monitor, format ekspor, status filter).
- **Query angka:** `z.coerce.number().int(...).min(...).max(...).default(...)` untuk `page`/`pageSize`.
- **Boolean/array/objek:** `z.boolean()`, `z.array(...)`, `z.object(...)`; update parsial memakai `.partial()`.
- **Aturan lintas field:** `.refine(...)` dan `.superRefine(...)` (contoh: alasan penolakan wajib, field minimum saat aksi tertentu).
- **Normalisasi:** `.transform(...)` (contoh: kota selain variasi Balikpapan ditolak, nilai `Kota Balikpapan` dinormalkan menjadi `Balikpapan`).
- **Tipe DTO:** setiap skema yang dipakai controller mengekspor `z.infer<typeof skema>` sebagai tipe input.

## `ZodValidationPipe`

File: `apps/api/src/common/zod-validation.pipe.ts`.

- Dipasang di parameter controller: `@Body(new ZodValidationPipe(createInstitutionSchema))`, `@Query(new ZodValidationPipe(auditLogQuerySchema))`.
- Pipe menerima `ZodType`, menjalankan `safeParse`, dan mengembalikan `result.data` bila valid.
- Bila gagal, pipe mengumpulkan semua isu ke `fieldErrors`:
  - kunci field = `issue.path.join('.')`, atau `"form"` bila path kosong;
  - nilai = array pesan dari `issue.message`.
- Response error:

```json
{
  "code": "VALIDATION_ERROR",
  "message": "Periksa kembali data yang dikirim.",
  "fieldErrors": {
    "from": ["Tanggal awal tidak boleh setelah tanggal akhir."]
  }
}
```

- Format ini dibaca frontend melalui `ApiError.fieldErrors` di `apps/web/src/lib/api.ts`.
- Untuk field gabungan, kunci `form` dipakai misalnya saat update tanpa perubahan (`emptyUpdate.body.fieldErrors.form` di pengujian).

## Pengujian

- Unit test skema berada di samping skema, misalnya `master-audit.schemas.spec.ts` dan `moderation.schemas.spec.ts`.
- E2E test memeriksa `body.code === 'VALIDATION_ERROR'` dan field spesifik di `body.fieldErrors` (lihat `apps/api/test/*.e2e-spec.ts`).
- Jalankan dengan `pnpm --filter @edutrax/api test` (unit) dan `pnpm --filter @edutrax/api test:e2e` (e2e).

## Rujukan file

- `apps/api/src/common/zod-validation.pipe.ts`
- `apps/api/src/**/*.schemas.ts`
- `apps/api/src/**/*.schemas.spec.ts`
- `apps/api/test/*.e2e-spec.ts`
- `apps/web/src/lib/api.ts`
