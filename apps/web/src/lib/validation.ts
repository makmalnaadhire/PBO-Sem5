import { INSTITUTION_SLUG_PATTERN } from "./slug";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(value: string): string | null {
  const normalized = value.trim();
  if (!normalized) {
    return "Email wajib diisi.";
  }
  if (normalized.length > 254) {
    return "Email maksimal 254 karakter.";
  }
  if (!EMAIL_PATTERN.test(normalized)) {
    return "Format email tidak valid.";
  }
  return null;
}

export function validateFullName(value: string): string | null {
  const normalized = value.trim();
  if (!normalized) {
    return "Nama lengkap wajib diisi.";
  }
  if (normalized.length < 2) {
    return "Nama lengkap minimal 2 karakter.";
  }
  if (normalized.length > 120) {
    return "Nama lengkap maksimal 120 karakter.";
  }
  return null;
}

export function validatePassword(value: string): string | null {
  if (!value) {
    return "Kata sandi wajib diisi.";
  }
  if (value.length < 8) {
    return "Kata sandi minimal 8 karakter.";
  }
  if (value.length > 128) {
    return "Kata sandi maksimal 128 karakter.";
  }
  return null;
}

export function validatePasswordConfirmation(
  password: string,
  confirmation: string,
): string | null {
  if (!confirmation) {
    return "Konfirmasi kata sandi wajib diisi.";
  }
  if (password !== confirmation) {
    return "Konfirmasi kata sandi tidak cocok.";
  }
  return null;
}

export function validateInstitutionName(value: string): string | null {
  const normalized = value.trim();
  if (normalized.length < 2) {
    return "Nama institusi minimal 2 karakter.";
  }
  if (normalized.length > 200) {
    return "Nama institusi maksimal 200 karakter.";
  }
  return null;
}

export function validateInstitutionSlug(value: string): string | null {
  if (value.length > 220) {
    return "Slug maksimal 220 karakter.";
  }
  if (!INSTITUTION_SLUG_PATTERN.test(value)) {
    return "Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung.";
  }
  return null;
}

export function validateInstitutionAddress(value: string): string | null {
  const normalized = value.trim();
  if (normalized.length < 3) {
    return "Alamat atau lokasi minimal 3 karakter.";
  }
  if (normalized.length > 500) {
    return "Alamat atau lokasi maksimal 500 karakter.";
  }
  return null;
}

export function validateInstitutionCity(value: string): string | null {
  const normalized = value.trim().toLowerCase();
  if (normalized === "balikpapan" || normalized === "kota balikpapan") {
    return null;
  }
  return "Wilayah layanan hanya Kota Balikpapan.";
}

export function validateInstitutionDescription(value: string): string | null {
  const normalized = value.trim();
  if (normalized.length < 5) {
    return "Deskripsi singkat minimal 5 karakter.";
  }
  if (normalized.length > 600) {
    return "Deskripsi singkat maksimal 600 karakter.";
  }
  return null;
}

export function focusFirstInvalidField(
  errors: Record<string, string | undefined>,
  order: string[],
): void {
  const firstField = order.find((field) => Boolean(errors[field]));
  if (!firstField) {
    return;
  }
  const element = document.getElementById(firstField);
  if (element instanceof HTMLElement) {
    element.focus();
  }
}
