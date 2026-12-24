import { z } from 'zod';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const listAuditorsQuerySchema = z.object({
  status: z.enum(['pending', 'active', 'rejected', 'all']).optional(),
});

export const verifyAuditorSchema = z
  .object({
    action: z.enum(['approve', 'reject']),
    homeInstitutionId: z
      .string()
      .trim()
      .refine(
        (value) => value === '' || UUID_PATTERN.test(value),
        'Institusi asal tidak valid.',
      )
      .nullable()
      .optional(),
    rejectionReason: z
      .string()
      .trim()
      .max(1000, 'Alasan penolakan maksimal 1000 karakter.')
      .optional(),
  })
  .superRefine((data, context) => {
    if (
      data.action === 'reject' &&
      (!data.rejectionReason || data.rejectionReason.trim() === '')
    ) {
      context.addIssue({
        code: 'custom',
        message: 'Alasan penolakan wajib diisi.',
        path: ['rejectionReason'],
      });
    }
  });

export type ListAuditorsQuery = z.infer<typeof listAuditorsQuerySchema>;
export type VerifyAuditorInput = z.infer<typeof verifyAuditorSchema>;
