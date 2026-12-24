import { z } from 'zod';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, 'Email maksimal 254 karakter.')
  .regex(EMAIL_PATTERN, 'Format email tidak valid.');
const fullNameSchema = z
  .string()
  .trim()
  .min(2, 'Nama lengkap minimal 2 karakter.')
  .max(120, 'Nama lengkap maksimal 120 karakter.');
const passwordSchema = z
  .string()
  .min(8, 'Kata sandi minimal 8 karakter.')
  .max(128, 'Kata sandi maksimal 128 karakter.');
const nextSchema = z
  .string()
  .max(500, 'Alamat tujuan terlalu panjang.')
  .optional();

export const registerUserSchema = z.object({
  fullName: fullNameSchema,
  email: emailSchema,
  password: passwordSchema,
  next: nextSchema,
});

export const registerAuditorSchema = registerUserSchema.extend({
  homeInstitutionId: z
    .string()
    .trim()
    .max(64)
    .refine(
      (value) => value === '' || UUID_PATTERN.test(value),
      'Institusi asal tidak valid.',
    )
    .optional(),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, 'Kata sandi wajib diisi.')
    .max(128, 'Kata sandi maksimal 128 karakter.'),
  next: nextSchema,
});

export type RegisterUserInput = z.infer<typeof registerUserSchema>;
export type RegisterAuditorInput = z.infer<typeof registerAuditorSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
