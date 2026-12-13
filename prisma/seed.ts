import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  complianceFor,
  ITEM_SCORE,
  totalScore,
  type ResponseValue,
  type ScoredItem,
} from "../lib/scoring";

const prisma = new PrismaClient();

type ZoneSeed = {
  nama_zona: string;
  deskripsi: string;
  bobot_zona: number;
  urutan_tahap: number;
  indicators: [string, string, number][];
};

const ZONES: ZoneSeed[] = [
  {
    nama_zona: "Akses Masuk & Parkir",
    deskripsi: "Parkir disabilitas, guiding block, ramp, dan pintu utama.",
    bobot_zona: 30,
    urutan_tahap: 2,
    indicators: [
      ["Parkir khusus disabilitas", "Tersedia, ditandai, dan dekat pintu masuk.", 25],
      ["Jalur pemandu (guiding block)", "Jalur taktil menerus dari gerbang ke pintu.", 25],
      ["Jalur landai (ramp)", "Kemiringan maksimal 1:12 dengan pegangan rambat.", 30],
      ["Lebar & mekanisme pintu utama", "Lebar bersih min. 90 cm dan mudah dibuka.", 20],
    ],
  },
  {
    nama_zona: "Sirkulasi Internal",
    deskripsi: "Koridor, lift/tangga, dan akses ruang layanan atau kelas.",
    bobot_zona: 25,
    urutan_tahap: 3,
    indicators: [
      ["Lebar koridor", "Lebar bersih min. 150 cm tanpa hambatan.", 30],
      ["Akses lift", "Lift tersedia dengan tombol braille dan audio.", 30],
      ["Akses ruang layanan/kelas", "Ambang pintu rata dan ruang manuver kursi roda.", 25],
      ["Tangga & pegangan rambat", "Pegangan di kedua sisi dan permukaan anti-slip.", 15],
    ],
  },
  {
    nama_zona: "Toilet & Ruang Layanan",
    deskripsi: "Toilet ramah disabilitas dan fasilitas sanitasi.",
    bobot_zona: 25,
    urutan_tahap: 3,
    indicators: [
      ["Toilet disabilitas tersedia", "Bilik khusus dengan ruang putar kursi roda.", 40],
      ["Pegangan & perlengkapan toilet", "Grab bar, kran tuas, dan tombol darurat.", 30],
      ["Akses menuju toilet", "Jalur menuju toilet bebas hambatan.", 30],
    ],
  },
  {
    nama_zona: "Penanda & Evakuasi",
    deskripsi: "Signage, braille, dan jalur evakuasi darurat.",
    bobot_zona: 20,
    urutan_tahap: 4,
    indicators: [
      ["Papan penanda (signage)", "Kontras tinggi, mudah dibaca, dan konsisten.", 30],
      ["Penanda braille", "Braille pada penanda ruang dan lift.", 20],
      ["Jalur evakuasi darurat", "Jalur aksesibel dengan rambu jelas.", 30],
      ["Alarm visual & audio", "Alarm dengan indikator suara dan cahaya.", 20],
    ],
  },
];

const INSTITUTIONS = [
  {
    nama_institusi: "Institut Teknologi Kalimantan (ITK)",
    jenis_institusi: "kampus",
    lokasi_wilayah: "Balikpapan Utara, Kota Balikpapan",
    alamat_lengkap: "Kampus ITK, Jl. Soekarno-Hatta Km 15, Karang Joang, Balikpapan Utara",
  },
  {
    nama_institusi: "Universitas Balikpapan (UNIBA)",
    jenis_institusi: "kampus",
    lokasi_wilayah: "Balikpapan Selatan, Kota Balikpapan",
    alamat_lengkap: "Kampus UNIBA, Jl. Pupuk Raya, Gn. Bahagia, Balikpapan Selatan",
  },
  {
    nama_institusi: "SMA Negeri 1 Balikpapan",
    jenis_institusi: "sekolah",
    lokasi_wilayah: "Balikpapan Kota, Kota Balikpapan",
    alamat_lengkap: "Jl. Kapten Piere Tendean No. 1, Balikpapan Kota",
  },
  {
    nama_institusi: "SMK Negeri 1 Balikpapan",
    jenis_institusi: "sekolah",
    lokasi_wilayah: "Balikpapan Selatan, Kota Balikpapan",
    alamat_lengkap: "Jl. Marsma R. Iswahyudi, Sepinggan, Balikpapan Selatan",
  },
  {
    nama_institusi: "Balai Latihan Kerja (BLK) Balikpapan",
    jenis_institusi: "pelatihan",
    lokasi_wilayah: "Balikpapan Selatan, Kota Balikpapan",
    alamat_lengkap: "Balai Latihan Kerja Balikpapan, kawasan Sepinggan, Balikpapan Selatan",
  },
  {
    nama_institusi: "Mal Pelayanan Publik (MPP) Kota Balikpapan",
    jenis_institusi: "layanan_publik",
    lokasi_wilayah: "Balikpapan Selatan, Kota Balikpapan",
    alamat_lengkap: "Mal Pelayanan Publik Kota Balikpapan, Jl. Ruhui Rahayu I, Balikpapan Selatan",
  },
] as const;

async function main() {
  await prisma.reportConfirmation.deleteMany();
  await prisma.publicReport.deleteMany();
  await prisma.auditResponse.deleteMany();
  await prisma.audit.deleteMany();
  await prisma.savedInstitution.deleteMany();
  await prisma.institution.deleteMany();
  await prisma.checklistIndicator.deleteMany();
  await prisma.auditZone.deleteMany();
  await prisma.user.deleteMany();

  const hash = await bcrypt.hash("password123", 10);
  const admin = await prisma.user.create({
    data: { nama: "Super Admin", email: "admin@edutrax.id", password: hash, role: "super_admin", status_akun: "active" },
  });
  const auditor = await prisma.user.create({
    data: {
      nama: "Auditor Contoh",
      email: "auditor@edutrax.id",
      password: hash,
      role: "auditor",
      status_akun: "active",
      kredensial_url: "https://example.com/kredensial/auditor-contoh",
    },
  });
  const user = await prisma.user.create({
    data: { nama: "Pengguna Contoh", email: "user@edutrax.id", password: hash, role: "public_user", status_akun: "active" },
  });
  const extraUser = await prisma.user.create({
    data: { nama: "Pengguna Kedua", email: "user2@edutrax.id", password: hash, role: "public_user", status_akun: "active" },
  });

  const zones: { id_zone: number; bobot: number; indicators: { id: number; bobot: number }[] }[] = [];
  for (const z of ZONES) {
    const zone = await prisma.auditZone.create({
      data: {
        nama_zona: z.nama_zona,
        deskripsi: z.deskripsi,
        bobot_zona: z.bobot_zona,
        urutan_tahap: z.urutan_tahap,
        indicators: {
          create: z.indicators.map(([nama, desk, bobot]) => ({
            nama_indikator: nama,
            deskripsi: desk,
            bobot_indikator: bobot,
          })),
        },
      },
      include: { indicators: true },
    });
    zones.push({
      id_zone: zone.id_zone,
      bobot: z.bobot_zona,
      indicators: zone.indicators.map((i) => ({ id: i.id_indicator, bobot: Number(i.bobot_indikator) })),
    });
  }

  const institutions = [];
  for (const inst of INSTITUTIONS) {
    institutions.push(await prisma.institution.create({ data: { ...inst, id_admin: admin.id_user } }));
  }

  const patterns: Record<number, ResponseValue[]> = {
    0: ["memenuhi", "sebagian", "memenuhi", "memenuhi", "memenuhi", "sebagian", "memenuhi", "memenuhi", "memenuhi", "memenuhi", "sebagian", "memenuhi", "memenuhi", "sebagian", "memenuhi", "memenuhi", "sebagian"],
    1: ["sebagian", "tidak_memenuhi", "sebagian", "memenuhi", "memenuhi", "tidak_memenuhi", "sebagian", "memenuhi", "sebagian", "sebagian", "sebagian", "na", "memenuhi", "tidak_memenuhi", "sebagian", "memenuhi", "sebagian"],
    2: ["memenuhi", "memenuhi", "sebagian", "memenuhi", "memenuhi", "memenuhi", "memenuhi", "sebagian", "memenuhi", "memenuhi", "memenuhi", "memenuhi", "sebagian", "memenuhi", "memenuhi"],
  };

  for (const [instIndex, values] of Object.entries(patterns)) {
    const institution = institutions[Number(instIndex)];
    const flat = zones.flatMap((z) => z.indicators.map((i) => ({ zoneId: z.id_zone, ...i })));
    const items: ScoredItem[] = flat.map((f, idx) => ({
      zoneId: f.zoneId,
      bobot: f.bobot,
      status: values[idx % values.length],
    }));
    const skor = totalScore(items, zones.map((z) => ({ zoneId: z.id_zone, bobot: z.bobot })));

    await prisma.audit.create({
      data: {
        id_institution: institution.id_institution,
        id_auditor: auditor.id_user,
        area_cakupan: "Seluruh gedung utama",
        periode_audit: "2026-S1",
        skor_total: skor,
        status_audit: "published",
        published_at: new Date(),
        rekomendasi: "Perbaiki jalur pemandu dan lengkapi perlengkapan toilet disabilitas.",
        responses: {
          create: flat.map((f, idx) => ({
            id_indicator: f.id,
            status_nilai: items[idx].status,
            skor_item: ITEM_SCORE[items[idx].status] ?? 0,
            catatan_temuan: items[idx].status === "memenuhi" ? null : "Perlu perbaikan sesuai standar.",
          })),
        },
      },
    });
    await prisma.institution.update({
      where: { id_institution: institution.id_institution },
      data: { skor_terakhir: skor, status_kepatuhan: complianceFor(skor) },
    });
  }

  const reports = [
    { inst: 0, zone: 0, judul: "Ramp terhalang kendaraan parkir", lokasi: "Gedung Laboratorium Terpadu, pintu utama", status: "ditinjau" as const },
    { inst: 1, zone: 2, judul: "Toilet aksesibel belum dapat digunakan", lokasi: "Gedung Rektorat, lantai 1", status: "terjadwal" as const },
    { inst: 2, zone: 1, judul: "Koridor menuju ruang kelas memiliki hambatan", lokasi: "Gedung sekolah, lantai 1", status: "selesai" as const },
    { inst: 4, zone: 3, judul: "Penanda jalur evakuasi belum terlihat jelas", lokasi: "Area ruang pelatihan", status: "menunggu" as const },
  ];
  const created = [];
  for (const r of reports) {
    created.push(
      await prisma.publicReport.create({
        data: {
          id_user: user.id_user,
          id_institution: institutions[r.inst].id_institution,
          id_zone: zones[r.zone].id_zone,
          judul_kendala: r.judul,
          detail_lokasi: r.lokasi,
          deskripsi: `${r.judul}. Kondisi ini menyulitkan pengguna kursi roda dan tunanetra.`,
          foto_bukti_url: "/images/seed/accessibility-audit.svg",
          status_laporan: r.status,
        },
      }),
    );
  }
  await prisma.reportConfirmation.create({
    data: { id_report: created[0].id_report, id_user: extraUser.id_user },
  });
  await prisma.savedInstitution.create({
    data: { id_user: user.id_user, id_institution: institutions[0].id_institution },
  });

  console.log("Seed selesai. Password semua akun contoh: password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
