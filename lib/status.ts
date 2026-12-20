import type { StatusAkses } from "@/lib/data/fasilitas-contoh";

/** Skor minimum (inklusif) untuk tiap status. Di bawah `sebagian` berarti "tidak". */
export const AMBANG_SKOR = { aksesibel: 80, sebagian: 50 } as const;

export const URUTAN_STATUS: StatusAkses[] = [
  "aksesibel",
  "sebagian",
  "tidak",
  "belum",
];

export const INFO_STATUS: Record<
  StatusAkses,
  { label: string; ambang: string }
> = {
  aksesibel: {
    label: "Aksesibel",
    ambang: `Skor ${AMBANG_SKOR.aksesibel} atau lebih`,
  },
  sebagian: {
    label: "Sebagian",
    ambang: `Skor ${AMBANG_SKOR.sebagian}–${AMBANG_SKOR.aksesibel - 1}`,
  },
  tidak: {
    label: "Tidak aksesibel",
    ambang: `Skor di bawah ${AMBANG_SKOR.sebagian}, atau ada butir kritis yang gagal`,
  },
  belum: { label: "Belum diaudit", ambang: "Belum ada audit lapangan" },
};
