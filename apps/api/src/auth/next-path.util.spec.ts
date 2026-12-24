import { describe, expect, it } from 'vitest';
import { sanitizeNextPath } from './next-path.util.js';

describe('sanitizeNextPath', () => {
  it('menerima path internal yang valid', () => {
    expect(sanitizeNextPath('/akun')).toBe('/akun');
    expect(sanitizeNextPath('/institusi/abc?tab=laporan')).toBe(
      '/institusi/abc?tab=laporan',
    );
    expect(sanitizeNextPath('  /auditor/status  ')).toBe('/auditor/status');
  });

  it('menolak URL eksternal, skema, dan path ganda', () => {
    expect(sanitizeNextPath('https://evil.example')).toBeNull();
    expect(sanitizeNextPath('//evil.example')).toBeNull();
    expect(sanitizeNextPath('/\\evil.example')).toBeNull();
    expect(sanitizeNextPath('javascript:alert(1)')).toBeNull();
    expect(sanitizeNextPath('/%2F%2Fevil.example')).toBeNull();
    expect(sanitizeNextPath('akun')).toBeNull();
    expect(sanitizeNextPath('%2F%2Fevil.example')).toBeNull();
    expect(sanitizeNextPath('/akun\nnext')).toBeNull();
    expect(sanitizeNextPath('')).toBeNull();
    expect(sanitizeNextPath(undefined)).toBeNull();
  });

  it('menolak encoding rusak dan path terlalu panjang', () => {
    expect(sanitizeNextPath('/%E0%A4%A')).toBeNull();
    expect(sanitizeNextPath(`/${'a'.repeat(500)}`)).toBeNull();
  });
});
