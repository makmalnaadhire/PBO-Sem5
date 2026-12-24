import { z } from 'zod';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const zoneNameSchema = z
  .string()
  .trim()
  .min(2, 'Nama zona minimal 2 karakter.')
  .max(150, 'Nama zona maksimal 150 karakter.');
const indicatorNameSchema = z
  .string()
  .trim()
  .min(2, 'Nama indikator minimal 2 karakter.')
  .max(200, 'Nama indikator maksimal 200 karakter.');
const descriptionSchema = z
  .string()
  .trim()
  .max(600, 'Deskripsi maksimal 600 karakter.');
const sortOrderSchema = z
  .number()
  .refine((value) => Number.isInteger(value), 'Urutan harus bilangan bulat.')
  .refine((value) => value >= 0, 'Urutan tidak boleh negatif.')
  .refine((value) => value <= 9999, 'Urutan maksimal 9999.');

export const createZoneSchema = z.object({
  name: zoneNameSchema,
  description: descriptionSchema.optional(),
  sortOrder: sortOrderSchema.optional(),
  isActive: z.boolean().optional(),
});

export const updateZoneSchema = createZoneSchema.partial();

export const createIndicatorSchema = z.object({
  name: indicatorNameSchema,
  description: descriptionSchema.optional(),
  sortOrder: sortOrderSchema.optional(),
  isActive: z.boolean().optional(),
  isCritical: z.boolean().optional(),
});

export const updateIndicatorSchema = createIndicatorSchema.partial();

const weightSchema = z
  .number()
  .refine((value) => Number.isFinite(value), 'Bobot harus berupa angka yang valid.')
  .refine((value) => value >= 0, 'Bobot tidak boleh negatif.')
  .refine((value) => value <= 1_000_000, 'Bobot maksimal 1000000.');
const stageSchema = z
  .number()
  .refine((value) => Number.isInteger(value), 'Tahap audit harus bilangan bulat.')
  .refine(
    (value) => value >= 1 && value <= 4,
    'Tahap audit harus di antara 1 dan 4.',
  );

export const draftItemSchema = z.object({
  indicatorId: z
    .string()
    .trim()
    .refine((value) => UUID_PATTERN.test(value), 'ID indikator tidak valid.'),
  weight: weightSchema,
  stage: stageSchema.optional(),
});

export const saveChecklistDraftSchema = z.object({
  notes: z
    .string()
    .trim()
    .max(1000, 'Catatan template maksimal 1000 karakter.')
    .optional(),
  items: z
    .array(draftItemSchema)
    .min(1, 'Minimal satu indikator aktif diperlukan untuk template.')
    .max(500, 'Maksimal 500 indikator per template.'),
});

export type CreateZoneInput = z.infer<typeof createZoneSchema>;
export type UpdateZoneInput = z.infer<typeof updateZoneSchema>;
export type CreateIndicatorInput = z.infer<typeof createIndicatorSchema>;
export type UpdateIndicatorInput = z.infer<typeof updateIndicatorSchema>;
export type SaveChecklistDraftInput = z.infer<typeof saveChecklistDraftSchema>;
