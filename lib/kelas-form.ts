// Kelas Tailwind bersama untuk form masuk dan daftar.

/** Isian ≥ 44px tinggi, teks 16px (mencegah zoom otomatis di iOS). */
export const KELAS_ISIAN =
  "min-h-11 w-full rounded-lg border border-input bg-card px-3 py-2 text-base text-foreground aria-invalid:border-status-tidak";

export const KELAS_LABEL = "font-semibold";

export const KELAS_PESAN_GALAT =
  "rounded-md border border-status-tidak bg-status-tidak-bg px-4 py-3 font-semibold text-status-tidak";

export const KELAS_GALAT_KOLOM = "font-semibold text-status-tidak";

export const KELAS_TAUTAN_TEKS =
  "inline-flex min-h-11 items-center rounded-md font-semibold text-primary underline underline-offset-4 hover:text-primary-hover hover:decoration-2";
