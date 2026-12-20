import type { StatusAkses } from "@/lib/data/fasilitas-contoh";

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
  aksesibel: { label: "Aksesibel", ambang: "Skor 80 atau lebih" },
  sebagian: { label: "Sebagian", ambang: "Skor 50–79" },
  tidak: {
    label: "Tidak aksesibel",
    ambang: "Skor di bawah 50, atau ada butir kritis yang gagal",
  },
  belum: { label: "Belum diaudit", ambang: "Belum ada audit lapangan" },
};
