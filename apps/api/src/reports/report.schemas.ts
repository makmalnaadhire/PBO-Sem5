import { z } from 'zod';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const createReportSchema = z.object({
  institutionId: z
    .string()
    .trim()
    .refine((value) => UUID_PATTERN.test(value), 'Institusi tidak valid.'),
  description: z
    .string()
    .trim()
    .min(5, 'Deskripsi kendala minimal 5 karakter.')
    .max(2000, 'Deskripsi kendala maksimal 2000 karakter.'),
  locationDetail: z
    .string()
    .trim()
    .min(3, 'Lokasi kendala minimal 3 karakter.')
    .max(500, 'Lokasi kendala maksimal 500 karakter.'),
});

export type CreateReportInput = z.infer<typeof createReportSchema>;
