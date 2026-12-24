import { z } from 'zod';

export const listDirectoryQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .max(100, 'Kata kunci pencarian maksimal 100 karakter.')
    .optional(),
  city: z
    .string()
    .trim()
    .max(120, 'Nama kota maksimal 120 karakter.')
    .optional(),
});

export type ListDirectoryQuery = z.infer<typeof listDirectoryQuerySchema>;
