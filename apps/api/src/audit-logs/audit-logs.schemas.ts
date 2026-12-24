import { z } from 'zod';

const dateQueryValueSchema = z
  .string()
  .trim()
  .min(1, 'Tanggal tidak boleh kosong.')
  .refine(
    (value) => {
      if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return !Number.isNaN(
          new Date(`${value}T00:00:00+08:00`).getTime(),
        );
      }
      if (/^\d{4}-\d{2}-\d{2}T/.test(value)) {
        return !Number.isNaN(new Date(value).getTime());
      }
      return false;
    },
    'Format tanggal atau waktu tidak valid.',
  );

export const auditLogQuerySchema = z.object({
  page: z.coerce
    .number()
    .int('Halaman harus berupa bilangan bulat.')
    .min(1, 'Halaman minimal 1.')
    .default(1),
  pageSize: z.coerce
    .number()
    .int('Ukuran halaman harus berupa bilangan bulat.')
    .min(1, 'Ukuran halaman minimal 1.')
    .max(100, 'Ukuran halaman maksimal 100.')
    .default(20),
  action: z
    .string()
    .trim()
    .max(100, 'Nama aksi maksimal 100 karakter.')
    .optional(),
  from: dateQueryValueSchema.optional(),
  to: dateQueryValueSchema.optional(),
});

export type AuditLogQuery = z.infer<typeof auditLogQuerySchema>;
