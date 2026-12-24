import { z } from 'zod';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const uuidSchema = z
  .string()
  .trim()
  .refine((value) => UUID_PATTERN.test(value), 'ID tidak valid.');

export const assignAuditSchema = z.object({
  reportId: uuidSchema,
  leadAuditorId: uuidSchema,
  monitorAuditorId: uuidSchema.nullable().optional(),
});

export const reviewTaskSchema = z.object({
  action: z.enum(['start', 'accept', 'reject']),
  reason: z
    .string()
    .trim()
    .max(1000, 'Alasan penolakan maksimal 1000 karakter.')
    .optional(),
});

export const stagePayloadSchema = z.object({
  entries: z
    .array(
      z.object({
        indicatorId: uuidSchema,
        valueNumeric: z
          .number()
          .refine(
            (value) => Number.isFinite(value),
            'Nilai indikator harus berupa angka valid.',
          )
          .refine(
            (value) => value >= 0 && value <= 100,
            'Nilai indikator harus di antara 0 dan 100.',
          ),
        finding: z
          .string()
          .trim()
          .max(2000, 'Temuan maksimal 2000 karakter.')
          .optional(),
      }),
    )
    .max(500, 'Maksimal 500 indikator per tahap.'),
});

export const monitorNoteSchema = z.object({
  note: z
    .string()
    .trim()
    .min(1, 'Catatan monitoring wajib diisi.')
    .max(2000, 'Catatan monitoring maksimal 2000 karakter.'),
});

export const monitorDecisionSchema = z
  .object({
    decision: z.enum(['approve', 'reject']),
    reason: z
      .string()
      .trim()
      .max(1000, 'Alasan revisi maksimal 1000 karakter.')
      .optional(),
  })
  .superRefine((data, context) => {
    if (
      data.decision === 'reject' &&
      (!data.reason || data.reason.trim() === '')
    ) {
      context.addIssue({
        code: 'custom',
        message: 'Alasan penolakan monitor wajib diisi.',
        path: ['reason'],
      });
    }
  });

export const exportQuerySchema = z.object({
  format: z.enum(['pdf', 'csv']),
});

export type AssignAuditInput = z.infer<typeof assignAuditSchema>;
export type ReviewTaskInput = z.infer<typeof reviewTaskSchema>;
export type StagePayloadInput = z.infer<typeof stagePayloadSchema>;
export type MonitorNoteInput = z.infer<typeof monitorNoteSchema>;
export type MonitorDecisionInput = z.infer<typeof monitorDecisionSchema>;
export type ExportQuery = z.infer<typeof exportQuerySchema>;
