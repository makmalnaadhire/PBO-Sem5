import { describe, expect, it } from 'vitest';
import {
  createIndicatorSchema,
  createZoneSchema,
  saveChecklistDraftSchema,
} from './master-audit.schemas.js';

const VALID_ID = '11111111-1111-4111-8111-111111111111';

describe('master audit schemas', () => {
  it('menerima bobot tidak negatif dan memangkas catatan', () => {
    const parsed = saveChecklistDraftSchema.parse({
      notes: '  Draft awal  ',
      items: [{ indicatorId: VALID_ID, weight: 0 }],
    });
    expect(parsed.notes).toBe('Draft awal');
    expect(parsed.items[0]?.weight).toBe(0);
  });

  it('menolak bobot negatif, bukan angka, dan tak terhingga', () => {
    for (const weight of [-0.1, '2', Number.NaN, Number.POSITIVE_INFINITY]) {
      const result = saveChecklistDraftSchema.safeParse({
        items: [{ indicatorId: VALID_ID, weight }],
      });
      expect(result.success).toBe(false);
    }
  });

  it('menolak daftar bobot kosong dan ID indikator tidak valid', () => {
    expect(saveChecklistDraftSchema.safeParse({ items: [] }).success).toBe(
      false,
    );
    expect(
      saveChecklistDraftSchema.safeParse({
        items: [{ indicatorId: 'bukan-uuid', weight: 1 }],
      }).success,
    ).toBe(false);
  });

  it('menerima penanda syarat kritis boolean dan menolak tipe lain', () => {
    expect(
      createIndicatorSchema.parse({
        name: 'Ramp',
        isCritical: true,
      }).isCritical,
    ).toBe(true);
    expect(
      createIndicatorSchema.safeParse({
        name: 'Ramp',
        isCritical: 'true',
      }).success,
    ).toBe(false);
  });

  it('menolak urutan zona negatif atau pecahan', () => {
    for (const sortOrder of [-1, 1.5]) {
      const result = createZoneSchema.safeParse({
        name: 'Zona Parkir',
        sortOrder,
      });
      expect(result.success).toBe(false);
    }
  });
});
