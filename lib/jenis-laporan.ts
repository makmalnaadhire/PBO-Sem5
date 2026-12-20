// Konstanta laporan warga. Dipakai server dan klien (tidak mengimpor db).

export const JENIS_LAPORAN = [
  { value: "data-salah", label: "Data salah" },
  { value: "fasilitas-berubah", label: "Fasilitas berubah" },
  { value: "belum-terdaftar", label: "Fasilitas belum terdaftar" },
] as const;

export type JenisLaporan = (typeof JENIS_LAPORAN)[number]["value"];

export const LABEL_JENIS_LAPORAN: Record<string, string> = Object.fromEntries(
  JENIS_LAPORAN.map((j) => [j.value, j.label]),
);

export const STATUS_LAPORAN = ["menunggu", "diterima", "ditolak"] as const;
export type StatusLaporan = (typeof STATUS_LAPORAN)[number];

export const LABEL_STATUS_LAPORAN: Record<StatusLaporan, string> = {
  menunggu: "Menunggu tinjauan",
  diterima: "Diterima",
  ditolak: "Ditolak",
};

/** Nilai pilihan "fasilitas tidak ada di daftar" pada form; disimpan sebagai null. */
export const FASILITAS_LAINNYA = "lainnya";

export const URAIAN_MIN = 10;
export const URAIAN_MAKS = 500;

/** Paling banyak laporan berstatus "menunggu" per pengguna. */
export const BATAS_MENUNGGU = 5;

export type KolomLaporan = "fasilitas" | "jenis" | "kategori" | "uraian";

export type HasilKirimLaporan = {
  ok: boolean;
  pesan: string;
  galat: Partial<Record<KolomLaporan, string>>;
  /** Isian yang dikirim, untuk mengisi ulang form saat galat. Kosong bila ok. */
  isian: Record<KolomLaporan, string>;
} | null;

export type HasilTinjau = { ok: boolean; pesan: string };
