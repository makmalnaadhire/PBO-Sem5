import { describe, expect, it } from 'vitest';
import {
  archiveReportSchema,
  listModerationReportsQuerySchema,
} from './moderation.schemas.js';

describe('moderation schemas', () => {
  it('mewajibkan alasan moderasi dan memangkas spasi', () => {
    const parsed = archiveReportSchema.parse({
      reason: '  Duplikat laporan sebelumnya  ',
    });
    expect(parsed.reason).toBe('Duplikat laporan sebelumnya');

    for (const reason of ['', '   ', 'x'.repeat(1001)]) {
      expect(archiveReportSchema.safeParse({ reason }).success).toBe(false);
    }
    expect(archiveReportSchema.safeParse({}).success).toBe(false);
  });

  it('menerima filter status non-arsip dan menolak status archived', () => {
    expect(
      listModerationReportsQuerySchema.safeParse({ status: 'submitted' })
        .success,
    ).toBe(true);
    expect(
      listModerationReportsQuerySchema.safeParse({ status: 'published' })
        .success,
    ).toBe(true);
    expect(
      listModerationReportsQuerySchema.safeParse({ status: 'archived' })
        .success,
    ).toBe(false);
    expect(
      listModerationReportsQuerySchema.safeParse({ status: 'lainnya' })
        .success,
    ).toBe(false);
  });

  it('membatasi panjang kata kunci pencarian', () => {
    expect(
      listModerationReportsQuerySchema.safeParse({
        q: 'x'.repeat(101),
      }).success,
    ).toBe(false);
    expect(
      listModerationReportsQuerySchema.safeParse({ q: 'laporan duplikat' })
        .success,
    ).toBe(true);
  });
});
