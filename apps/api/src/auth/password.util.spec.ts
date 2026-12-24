import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from './password.util.js';

describe('password utility', () => {
  it('membuat hash unik dan memverifikasi kata sandi yang benar', async () => {
    const first = await hashPassword('KataSandi123!');
    const second = await hashPassword('KataSandi123!');

    expect(first).not.toBe(second);
    expect(first.startsWith('scrypt$')).toBe(true);
    await expect(verifyPassword('KataSandi123!', first)).resolves.toBe(true);
    await expect(verifyPassword('Salah123!', first)).resolves.toBe(false);
  });

  it('menolak hash yang rusak atau tidak dikenal', async () => {
    await expect(verifyPassword('apa saja', '')).resolves.toBe(false);
    await expect(
      verifyPassword('apa saja', 'scrypt$1$2$3$rusak'),
    ).resolves.toBe(false);
    await expect(
      verifyPassword('apa saja', 'bcrypt$32768$8$1$abc$def'),
    ).resolves.toBe(false);
  });
});
