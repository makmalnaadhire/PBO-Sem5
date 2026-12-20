// Tipe domain bersama. Data contoh ada di lib/data/*-contoh.ts (dipakai seed).

export type StatusAkses = "aksesibel" | "sebagian" | "tidak" | "belum";

export const JENIS_FASILITAS = [
  "Taman & ruang terbuka",
  "Transportasi",
  "Kantor layanan",
  "Kesehatan",
  "Tempat ibadah",
] as const;

export type JenisFasilitas = (typeof JENIS_FASILITAS)[number];

export type Fasilitas = {
  id: string;
  nama: string;
  jenis: JenisFasilitas;
  kecamatan: string;
  status: StatusAkses;
  /** Skor 0–100; null kalau belum diaudit. */
  skor: number | null;
  ringkasan: string;
  /** Tanggal ISO (YYYY-MM-DD); null kalau belum diaudit. */
  tanggalAudit: string | null;
  /** Koordinat WGS84 dari Nominatim OpenStreetMap. */
  lokasi: { lat: number; lng: number };
};

export type KategoriId =
  | "akses"
  | "horizontal"
  | "vertikal"
  | "toilet"
  | "informasi"
  | "layanan";

export const KATEGORI: { id: KategoriId; label: string }[] = [
  { id: "akses", label: "Akses menuju & parkir" },
  { id: "horizontal", label: "Jalur & sirkulasi horizontal" },
  { id: "vertikal", label: "Sirkulasi vertikal" },
  { id: "toilet", label: "Toilet aksesibel" },
  { id: "informasi", label: "Informasi & penanda" },
  { id: "layanan", label: "Layanan pendukung" },
];

export type HasilButir = "ya" | "tidak" | "tidak-berlaku";

export type Butir = {
  id: string;
  kategori: KategoriId;
  teks: string;
  hasil: HasilButir;
  kritis?: boolean;
  /** Satuan "rasio" ditampilkan sebagai 1:nilai. */
  ukuran?: { nilai: number; satuan: string; syarat: string };
  catatan?: string;
};

export type AuditFasilitas = {
  fasilitasId: string;
  auditor: string;
  butir: Butir[];
};
