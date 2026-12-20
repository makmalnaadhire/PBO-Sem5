import type { Butir, KategoriId } from "@/lib/data/checklist-contoh";
import type { StatusAkses } from "@/lib/data/fasilitas-contoh";
import { AMBANG_SKOR } from "@/lib/status";

/** Status hasil audit; "belum" tidak pernah muncul dari perhitungan skor. */
export type StatusTerhitung = Exclude<StatusAkses, "belum">;

export type RekapButir = {
  ya: number;
  tidak: number;
  tidakBerlaku: number;
  /** ya + tidak */
  berlaku: number;
};

export function rekapButir(butir: readonly Butir[]): RekapButir {
  let ya = 0;
  let tidak = 0;
  let tidakBerlaku = 0;
  for (const b of butir) {
    if (b.hasil === "ya") ya++;
    else if (b.hasil === "tidak") tidak++;
    else tidakBerlaku++;
  }
  return { ya, tidak, tidakBerlaku, berlaku: ya + tidak };
}

function hitungSkor({ ya, berlaku }: RekapButir): number | null {
  if (berlaku === 0) return null;
  return Math.round((ya / berlaku) * 100);
}

/** ya ÷ (ya + tidak) × 100, dibulatkan. null kalau tidak ada butir berlaku. */
export function skorKategori(
  butir: readonly Butir[],
  kategori: KategoriId,
): number | null {
  return hitungSkor(rekapButir(butir.filter((b) => b.kategori === kategori)));
}

/** Total ya ÷ total (ya + tidak) × 100, dibulatkan. null kalau tidak ada butir berlaku. */
export function skorTotal(butir: readonly Butir[]): number | null {
  return hitungSkor(rekapButir(butir));
}

export function adaKritisGagal(butir: readonly Butir[]): boolean {
  return butir.some((b) => b.kritis === true && b.hasil === "tidak");
}

export function statusKategori(skor: number): StatusTerhitung {
  if (skor >= AMBANG_SKOR.aksesibel) return "aksesibel";
  if (skor >= AMBANG_SKOR.sebagian) return "sebagian";
  return "tidak";
}

export function statusDariSkor(
  skor: number,
  kritisGagal: boolean,
): StatusTerhitung {
  return kritisGagal ? "tidak" : statusKategori(skor);
}
