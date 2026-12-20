// DATA CONTOH — belum hasil audit lapangan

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
  /** Posisi pada peta ilustrasi, dalam persen lebar/tinggi. */
  posisi: { x: number; y: number };
};

export const fasilitasContoh: Fasilitas[] = [
  {
    id: "pelabuhan-semayang",
    nama: "Pelabuhan Semayang",
    jenis: "Transportasi",
    kecamatan: "Balikpapan Kota",
    status: "sebagian",
    skor: 61,
    ringkasan:
      "Contoh temuan: jalur landai ada di area keberangkatan, tetapi akses ke kapal dan papan informasi belum ramah pengguna kursi roda.",
    tanggalAudit: "2026-10-14",
    posisi: { x: 28, y: 74 },
  },
  {
    id: "taman-bekapai",
    nama: "Taman Bekapai",
    jenis: "Taman & ruang terbuka",
    kecamatan: "Balikpapan Kota",
    status: "aksesibel",
    skor: 82,
    ringkasan:
      "Contoh temuan: jalur pejalan rata dengan ubin pemandu, ada tempat duduk teduh; beberapa tepi trotoar masih tanpa ram.",
    tanggalAudit: "2026-10-02",
    posisi: { x: 38, y: 80 },
  },
  {
    id: "kantor-wali-kota",
    nama: "Kantor Wali Kota Balikpapan",
    jenis: "Kantor layanan",
    kecamatan: "Balikpapan Kota",
    status: "sebagian",
    skor: 74,
    ringkasan:
      "Contoh temuan: loket layanan dapat dijangkau dan ada ram di pintu utama; toilet aksesibel dan parkir khusus masih kurang.",
    tanggalAudit: "2026-09-23",
    posisi: { x: 44, y: 78 },
  },
  {
    id: "lapangan-merdeka",
    nama: "Lapangan Merdeka",
    jenis: "Taman & ruang terbuka",
    kecamatan: "Balikpapan Kota",
    status: "tidak",
    skor: 44,
    ringkasan:
      "Contoh temuan: pintu masuk bertangga tanpa ram dan permukaan jalur tidak rata, sehingga butir kritis akses masuk gagal.",
    tanggalAudit: "2026-09-30",
    posisi: { x: 34, y: 77 },
  },
  {
    id: "masjid-agung-at-taqwa",
    nama: "Masjid Agung At-Taqwa",
    jenis: "Tempat ibadah",
    kecamatan: "Balikpapan Kota",
    status: "sebagian",
    skor: 57,
    ringkasan:
      "Contoh temuan: ruang utama bisa dicapai lewat ram samping; tempat wudu dan toilet belum menyediakan fasilitas aksesibel.",
    tanggalAudit: "2026-10-09",
    posisi: { x: 47, y: 75 },
  },
  {
    id: "rsud-beriman",
    nama: "RSUD Beriman",
    jenis: "Kesehatan",
    kecamatan: "Balikpapan Tengah",
    status: "sebagian",
    skor: 79,
    ringkasan:
      "Contoh temuan: lift dan toilet aksesibel tersedia; penanda arah taktil dan informasi suara di ruang tunggu belum ada.",
    tanggalAudit: "2026-11-05",
    posisi: { x: 36, y: 56 },
  },
  {
    id: "terminal-batu-ampar",
    nama: "Terminal Batu Ampar",
    jenis: "Transportasi",
    kecamatan: "Balikpapan Utara",
    status: "tidak",
    skor: 38,
    ringkasan:
      "Contoh temuan: peron lebih tinggi dari jalan tanpa ram, tidak ada ubin pemandu, dan toilet tidak dapat dimasuki kursi roda.",
    tanggalAudit: "2026-11-12",
    posisi: { x: 40, y: 30 },
  },
  {
    id: "bandara-sams-sepinggan",
    nama: "Bandara SAMS Sepinggan",
    jenis: "Transportasi",
    kecamatan: "Balikpapan Selatan",
    status: "aksesibel",
    skor: 88,
    ringkasan:
      "Contoh temuan: akses tanpa tangga dari drop-off hingga ruang tunggu, toilet aksesibel, dan layanan pendampingan tersedia.",
    tanggalAudit: "2026-11-20",
    posisi: { x: 66, y: 72 },
  },
  {
    id: "pantai-manggar-segara-sari",
    nama: "Pantai Manggar Segara Sari",
    jenis: "Taman & ruang terbuka",
    kecamatan: "Balikpapan Timur",
    status: "belum",
    skor: null,
    ringkasan: "Belum diaudit. Jadwal audit lapangan belum ditentukan.",
    tanggalAudit: null,
    posisi: { x: 84, y: 64 },
  },
];

export function cariFasilitas(id: string): Fasilitas | undefined {
  return fasilitasContoh.find((f) => f.id === id);
}
