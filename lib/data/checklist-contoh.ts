// DATA CONTOH — belum hasil audit lapangan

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

export const auditContoh: AuditFasilitas[] = [
  {
    fasilitasId: "pelabuhan-semayang",
    auditor: "[NAMA AUDITOR]",
    butir: [
      // Akses menuju & parkir: 4 berlaku (3 ya)
      {
        id: "akses-1",
        kategori: "akses",
        teks: "Ada jalur masuk tanpa tangga",
        hasil: "ya",
        kritis: true,
      },
      { id: "akses-2", kategori: "akses", teks: "Ram masuk tersedia", hasil: "ya" },
      {
        id: "akses-3",
        kategori: "akses",
        teks: "Kemiringan ram masuk",
        hasil: "tidak",
        ukuran: { nilai: 8, satuan: "rasio", syarat: "≤ 1:12" },
      },
      {
        id: "akses-4",
        kategori: "akses",
        teks: "Parkir khusus tersedia dekat pintu masuk",
        hasil: "ya",
      },

      // Jalur & sirkulasi horizontal: 9 berlaku (5 ya), 1 tidak berlaku
      {
        id: "horizontal-1",
        kategori: "horizontal",
        teks: "Lebar pintu masuk utama",
        hasil: "ya",
        kritis: true,
        ukuran: { nilai: 120, satuan: "cm", syarat: "≥ 90 cm" },
      },
      {
        id: "horizontal-2",
        kategori: "horizontal",
        teks: "Permukaan jalur rata dan tidak licin",
        hasil: "ya",
      },
      {
        id: "horizontal-3",
        kategori: "horizontal",
        teks: "Jalur pemandu menerus hingga loket",
        hasil: "tidak",
        catatan: "Jalur pemandu terputus di area loket.",
      },
      {
        id: "horizontal-4",
        kategori: "horizontal",
        teks: "Lebar jalur sirkulasi cukup untuk kursi roda",
        hasil: "ya",
      },
      {
        id: "horizontal-5",
        kategori: "horizontal",
        teks: "Ruang putar kursi roda tersedia di area tunggu",
        hasil: "tidak",
      },
      {
        id: "horizontal-6",
        kategori: "horizontal",
        teks: "Tidak ada penghalang di jalur utama",
        hasil: "ya",
      },
      {
        id: "horizontal-7",
        kategori: "horizontal",
        teks: "Loket memiliki bagian meja rendah",
        hasil: "tidak",
      },
      {
        id: "horizontal-8",
        kategori: "horizontal",
        teks: "Akses ke kapal dapat dilalui kursi roda",
        hasil: "tidak",
      },
      {
        id: "horizontal-9",
        kategori: "horizontal",
        teks: "Area tunggu menyediakan tempat untuk kursi roda",
        hasil: "ya",
      },
      {
        id: "horizontal-10",
        kategori: "horizontal",
        teks: "Pintu putar dilengkapi pintu alternatif",
        hasil: "tidak-berlaku",
        catatan: "Tidak ada pintu putar.",
      },

      // Sirkulasi vertikal: 5 berlaku (4 ya), 2 tidak berlaku
      {
        id: "vertikal-1",
        kategori: "vertikal",
        teks: "Undakan di pintu masuk dilengkapi ram",
        hasil: "ya",
      },
      {
        id: "vertikal-2",
        kategori: "vertikal",
        teks: "Ram memiliki pegangan rambat di kedua sisi",
        hasil: "ya",
      },
      {
        id: "vertikal-3",
        kategori: "vertikal",
        teks: "Tepi ram diberi pembatas",
        hasil: "ya",
      },
      {
        id: "vertikal-4",
        kategori: "vertikal",
        teks: "Ada bordes datar di ujung ram",
        hasil: "ya",
      },
      {
        id: "vertikal-5",
        kategori: "vertikal",
        teks: "Tepi undakan diberi penanda warna kontras",
        hasil: "tidak",
      },
      {
        id: "vertikal-6",
        kategori: "vertikal",
        teks: "Lift tersedia",
        hasil: "tidak-berlaku",
        catatan: "Bangunan satu lantai.",
      },
      {
        id: "vertikal-7",
        kategori: "vertikal",
        teks: "Tombol lift dapat dijangkau dari kursi roda",
        hasil: "tidak-berlaku",
        catatan: "Bangunan satu lantai.",
      },

      // Toilet aksesibel: 3 berlaku (0 ya)
      {
        id: "toilet-1",
        kategori: "toilet",
        teks: "Toilet aksesibel tersedia",
        hasil: "tidak",
        catatan: "Toilet aksesibel tidak tersedia.",
      },
      {
        id: "toilet-2",
        kategori: "toilet",
        teks: "Pegangan rambat tersedia di toilet umum",
        hasil: "tidak",
      },
      {
        id: "toilet-3",
        kategori: "toilet",
        teks: "Pintu toilet umum cukup lebar untuk kursi roda",
        hasil: "tidak",
      },

      // Informasi & penanda: 4 berlaku (2 ya), 1 tidak berlaku
      {
        id: "informasi-1",
        kategori: "informasi",
        teks: "Papan penunjuk arah mudah dibaca",
        hasil: "ya",
      },
      {
        id: "informasi-2",
        kategori: "informasi",
        teks: "Simbol aksesibilitas dipasang pada fasilitas aksesibel",
        hasil: "ya",
      },
      {
        id: "informasi-3",
        kategori: "informasi",
        teks: "Informasi keberangkatan tersedia dalam bentuk suara",
        hasil: "tidak",
      },
      {
        id: "informasi-4",
        kategori: "informasi",
        teks: "Papan informasi dapat dibaca dari kursi roda",
        hasil: "tidak",
      },
      {
        id: "informasi-5",
        kategori: "informasi",
        teks: "Penanda lift dilengkapi huruf Braille",
        hasil: "tidak-berlaku",
        catatan: "Tidak ada lift.",
      },

      // Layanan pendukung: 3 berlaku (3 ya)
      {
        id: "layanan-1",
        kategori: "layanan",
        teks: "Kursi roda bisa dipinjam di loket",
        hasil: "ya",
      },
      {
        id: "layanan-2",
        kategori: "layanan",
        teks: "Petugas pendamping siaga",
        hasil: "ya",
      },
      {
        id: "layanan-3",
        kategori: "layanan",
        teks: "Ada antrean prioritas di loket",
        hasil: "ya",
      },
    ],
  },
];

export function cariAudit(fasilitasId: string): AuditFasilitas | undefined {
  return auditContoh.find((a) => a.fasilitasId === fasilitasId);
}
