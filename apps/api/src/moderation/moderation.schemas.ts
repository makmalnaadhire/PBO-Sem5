import { z } from 'zod';

const moderationStatusFilterSchema = z.enum([
  'submitted',
  'assigned',
  'in_review',
  'in_audit',
  'pending_monitor',
  'revision_required',
  'published',
  'rejected',
]);

export const listModerationReportsQuerySchema = z.object({
  status: moderationStatusFilterSchema.optional(),
  q: z
    .string()
    .trim()
    .max(100, 'Kata kunci pencarian maksimal 100 karakter.')
    .optional(),
});

export const archiveReportSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, 'Alasan moderasi wajib diisi.')
    .max(1000, 'Alasan moderasi maksimal 1000 karakter.'),
});

export type ListModerationReportsQuery = z.infer<
  typeof listModerationReportsQuerySchema
>;
export type ArchiveReportInput = z.infer<typeof archiveReportSchema>;
