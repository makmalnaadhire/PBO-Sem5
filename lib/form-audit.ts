// Tipe dan aturan form audit yang dipakai bersama oleh server dan klien.
// Tidak boleh mengimpor db: file ini ikut ter-bundle ke peramban.
import type { HasilButir, KategoriId } from "@/lib/types";

/** Satu butir pada form audit: template + isian saat ini. */
export type ButirForm = {
  templateId: string;
  kode: string;
  kategori: KategoriId;
  teks: string;
  kritis: boolean;
  /** "cm", "rasio", dst. Satuan "rasio" berarti 1:nilai. */
  satuan: string | null;
  operator: "gte" | "lte" | null;
  batas: number | null;
  syaratTeks: string | null;
  hasil: HasilButir | null;
  nilai: number | null;
  catatan: string | null;
};

/** Isian satu butir yang dikirim ke server action. */
export type IsianButir = {
  templateId: string;
  hasil: HasilButir | null;
  nilai: number | null;
  catatan: string | null;
};

export const BATAS_CATATAN = 500;

/** Hasil server action. `galat` berisi pesan per templateId per kolom. */
export type HasilAksi =
  | { ok: true; disimpanPada: string }
  | {
      ok: false;
      pesan: string;
      galat?: Record<string, Partial<Record<"hasil" | "nilai" | "catatan", string>>>;
    };

/**
 * Apakah hasil ukur memenuhi syarat. Untuk satuan "rasio", nilai adalah n
 * pada 1:n; syarat "≤ 1:12" (kemiringan paling curam 1:12) disimpan sebagai
 * operator "gte" batas 12, karena makin besar n makin landai.
 * null kalau butir tidak punya pembanding atau nilainya tidak sah.
 */
export function memenuhiSyarat(
  butir: Pick<ButirForm, "operator" | "batas">,
  nilai: number | null,
): boolean | null {
  if (nilai === null || !Number.isFinite(nilai) || nilai <= 0) return null;
  if (butir.operator === null || butir.batas === null) return null;
  return butir.operator === "gte" ? nilai >= butir.batas : nilai <= butir.batas;
}
