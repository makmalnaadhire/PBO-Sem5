import { z } from 'zod';
import { INSTITUTION_SLUG_PATTERN } from './institution-slug.util.js';

const nameSchema = z
  .string()
  .trim()
  .min(2, 'Nama institusi minimal 2 karakter.')
  .max(200, 'Nama institusi maksimal 200 karakter.');
const addressSchema = z
  .string()
  .trim()
  .min(3, 'Alamat atau lokasi minimal 3 karakter.')
  .max(500, 'Alamat atau lokasi maksimal 500 karakter.');
const citySchema = z
  .string()
  .trim()
  .refine(
    (value) => {
      const normalized = value.toLowerCase();
      return normalized === 'balikpapan' || normalized === 'kota balikpapan';
    },
    'Wilayah layanan hanya Kota Balikpapan.',
  )
  .transform(() => 'Balikpapan');
const descriptionSchema = z
  .string()
  .trim()
  .min(5, 'Deskripsi singkat minimal 5 karakter.')
  .max(600, 'Deskripsi singkat maksimal 600 karakter.');
const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(220, 'Slug maksimal 220 karakter.')
  .refine(
    (value) => value === '' || INSTITUTION_SLUG_PATTERN.test(value),
    'Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung.',
  )
  .optional();

export const createInstitutionSchema = z.object({
  name: nameSchema,
  slug: slugSchema,
  address: addressSchema,
  city: citySchema,
  description: descriptionSchema,
  isActive: z.boolean().optional(),
});

export const updateInstitutionSchema = z
  .object({
    name: nameSchema,
    slug: slugSchema,
    address: addressSchema,
    city: citySchema,
    description: descriptionSchema,
    isActive: z.boolean().optional(),
  })
  .partial();

export type CreateInstitutionInput = z.infer<typeof createInstitutionSchema>;
export type UpdateInstitutionInput = z.infer<typeof updateInstitutionSchema>;
