import { describe, expect, it } from 'vitest';
import {
  INSTITUTION_SLUG_PATTERN,
  slugifyInstitutionName,
} from './institution-slug.util.js';

describe('slugifyInstitutionName', () => {
  it('membentuk slug dari nama dengan spasi dan simbol', () => {
    expect(slugifyInstitutionName('Dinas Kesehatan Kota Balikpapan')).toBe(
      'dinas-kesehatan-kota-balikpapan',
    );
    expect(slugifyInstitutionName('  Puskesmas  Balikpapan  ')).toBe(
      'puskesmas-balikpapan',
    );
    expect(slugifyInstitutionName('Kantor Layanan & Publik (Balikpapan)')).toBe(
      'kantor-layanan-publik-balikpapan',
    );
  });

  it('menormalkan diakritik dan huruf besar', () => {
    expect(slugifyInstitutionName('Balai Layanan Élégant Balikpapan')).toBe(
      'balai-layanan-elegant-balikpapan',
    );
    expect(slugifyInstitutionName('KANTOR KECAMATAN BALIKPAPAN')).toBe(
      'kantor-kecamatan-balikpapan',
    );
  });

  it('mengembalikan string kosong untuk nama tanpa huruf atau angka', () => {
    expect(slugifyInstitutionName('!!! ---')).toBe('');
    expect(slugifyInstitutionName('')).toBe('');
  });

  it('membatasi panjang slug dan tidak menyisakan tanda hubung di ujung', () => {
    const slug = slugifyInstitutionName('a'.repeat(250));
    expect(slug).toHaveLength(200);
    expect(slug.endsWith('-')).toBe(false);
    expect(INSTITUTION_SLUG_PATTERN.test(slug)).toBe(true);
  });
});
