/**
 * Ringkasan template audit bawaan untuk halaman publik "Cara kerja".
 * Isinya harus sama dengan MASTER_AUDIT_ZONES di apps/api/prisma/seed.ts.
 */
export interface GuideIndicator {
  name: string;
  weight: number;
  check: string;
  critical?: boolean;
}

export interface GuideStage {
  stage: number;
  zone: string;
  weight: number;
  indicators: GuideIndicator[];
}

export const AUDIT_STAGES: GuideStage[] = [
  {
    stage: 1,
    zone: "Parkir dan jalur",
    weight: 20,
    indicators: [
      {
        name: "Parkir disabilitas",
        weight: 8,
        check:
          "Lebar minimal 370 cm (tunggal) atau 620 cm (ganda), paling jauh 60 m dari pintu masuk.",
      },
      {
        name: "Jalur ke gedung",
        weight: 12,
        check:
          "Lebar minimal 150 cm, sambungan permukaan maksimal 1,25 cm, ada jalur pemandu, tidak terhalang.",
      },
    ],
  },
  {
    stage: 2,
    zone: "Pintu masuk",
    weight: 35,
    indicators: [
      {
        name: "Ramp atau akses tanpa tangga",
        weight: 20,
        critical: true,
        check:
          "Kelandaian luar maksimal 1:12, lebar minimal 95 cm, pegangan di dua sisi setinggi 65 dan 80 cm.",
      },
      {
        name: "Pintu masuk utama",
        weight: 15,
        critical: true,
        check:
          "Lebar bukaan minimal 90 cm, gagang maksimal 110 cm dari lantai.",
      },
    ],
  },
  {
    stage: 3,
    zone: "Sirkulasi dalam",
    weight: 25,
    indicators: [
      {
        name: "Koridor",
        weight: 8,
        check:
          "Lebar minimal 92 cm untuk satu kursi roda, 184 cm untuk dua, tidak terhalang.",
      },
      {
        name: "Pintu ruangan",
        weight: 7,
        check: "Lebar bukaan minimal 80 cm.",
      },
      {
        name: "Akses antarlantai",
        weight: 10,
        check:
          "Lift (ruang minimal 120 x 230 cm, pintu minimal 110 cm, tombol braille) atau ramp dalam maksimal 1:10.",
      },
    ],
  },
  {
    stage: 4,
    zone: "Toilet dan informasi",
    weight: 20,
    indicators: [
      {
        name: "Toilet disabilitas",
        weight: 15,
        check:
          "Ruang minimal 152,5 x 227,5 cm, pintu minimal 90 cm membuka ke luar, ada pegangan dan tombol darurat.",
      },
      {
        name: "Rambu dan informasi",
        weight: 5,
        check:
          "Rambu mudah dibaca, ada penunjuk ke fasilitas disabilitas, ada braille.",
      },
    ],
  },
];

export const RATING_GUIDE = [
  { value: 0, label: "Tidak ada, atau tidak bisa dipakai" },
  { value: 30, label: "Ada, tetapi butuh bantuan orang lain" },
  {
    value: 60,
    label:
      "Bisa dipakai mandiri, tetapi ada ukuran yang tidak memenuhi standar",
  },
  { value: 100, label: "Semua yang diperiksa memenuhi standar" },
];

const RAMP_WEIGHT = 20;
const CRITICAL_MINIMUM = 30;
const CRITICAL_CAP = 49;

/** Contoh: hanya ramp yang berubah, delapan indikator lain bernilai 100. */
export function exampleScore(rampRating: number) {
  const computed = 100 - RAMP_WEIGHT + (rampRating * RAMP_WEIGHT) / 100;
  const capped = rampRating < CRITICAL_MINIMUM && computed > CRITICAL_CAP;
  return { computed, final: capped ? CRITICAL_CAP : computed, capped };
}
