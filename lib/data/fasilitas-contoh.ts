// DATA CONTOH — belum hasil audit lapangan

import type { Fasilitas } from "@/lib/types";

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
    lokasi: { lat: -1.2734299, lng: 116.8054346 },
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
    lokasi: { lat: -1.2768268, lng: 116.8338751 },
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
    lokasi: { lat: -1.276619, lng: 116.8276647 }, // Nominatim: "Balai Kota Balikpapan"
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
    lokasi: { lat: -1.2793649, lng: 116.8160125 }, // Nominatim: "Lapangan Merdeka I" (ada I, II, III)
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
    lokasi: { lat: -1.2768303, lng: 116.8292457 }, // Nominatim: "Masjid At Taqwa", Klandasan Ulu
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
    lokasi: { lat: -1.2636746, lng: 116.8475831 },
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
    lokasi: { lat: -1.2202593, lng: 116.8568074 },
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
    lokasi: { lat: -1.2669684, lng: 116.8970703 },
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
    lokasi: { lat: -1.2108197, lng: 116.9783536 }, // Nominatim: "Pantai Manggar", Lamaru
  },
];

export function cariFasilitas(id: string): Fasilitas | undefined {
  return fasilitasContoh.find((f) => f.id === id);
}
