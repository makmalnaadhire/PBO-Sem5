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
      ["Lift / akses vertikal lantai atas", "Lift aksesibel untuk mencapai lantai atas; bila tidak tersedia, sediakan layanan prioritas di lantai dasar.", 30],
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
const INDICATOR_NAMES = ZONES.flatMap((zone) => zone.indicators.map(([name]) => name));

const INSTITUTIONS = [
  {
    nama_institusi: "Gedung Putih (Main Office & FIKOM)",
    jenis_institusi: "sekolah",
    lokasi_wilayah: "4 Lantai · Tanpa Lift (Tangga)",
    alamat_lengkap: "Universitas Mulia Balikpapan, Jl. Letjen Zaini Azhar Maulani No. 9, Damai Bahagia, Balikpapan Selatan. Gedung 4 lantai; akses vertikal hanya tangga.",
  },
  {
    nama_institusi: "Gedung FEB",
    jenis_institusi: "kampus",
    lokasi_wilayah: "2 Lantai · Tanpa Lift (Tangga)",
    alamat_lengkap: "Universitas Mulia Balikpapan, Jl. Letjen Zaini Azhar Maulani No. 9, Damai Bahagia, Balikpapan Selatan. Gedung FEB 2 lantai; akses vertikal hanya tangga.",
  },
  {
    nama_institusi: "Gedung ChengHo",
    jenis_institusi: "pelatihan",
    lokasi_wilayah: "3 Lantai (2 Utama) · Tanpa Lift",
    alamat_lengkap: "Universitas Mulia Balikpapan, Jl. Letjen Zaini Azhar Maulani No. 9, Damai Bahagia, Balikpapan Selatan. Dua lantai utama aktif; lantai 3 berupa lantai kosong tanpa fasilitas.",
  },
  {
    nama_institusi: "Gedung Teknik",
    jenis_institusi: "kampus",
    lokasi_wilayah: "3 Lantai · Tanpa Lift (Tangga)",
    alamat_lengkap: "Universitas Mulia Balikpapan, Jl. Letjen Zaini Azhar Maulani No. 9, Damai Bahagia, Balikpapan Selatan. Gedung Teknik 3 lantai; akses vertikal hanya tangga.",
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
  await prisma.user.create({
    data: {
      nama: "Auditor Baru",
      email: "auditor.baru@edutrax.id",
      password: hash,
      role: "auditor",
      status_akun: "pending",
      kredensial_url: "https://example.com/kredensial/auditor-baru",
    },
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

  const patterns: ResponseValue[][] = [
    ["sebagian", "memenuhi", "sebagian", "memenuhi", "memenuhi", "tidak_memenuhi", "sebagian", "sebagian", "sebagian", "sebagian", "sebagian", "memenuhi", "na", "sebagian", "memenuhi"],
    ["memenuhi", "na", "memenuhi", "memenuhi", "memenuhi", "tidak_memenuhi", "memenuhi", "sebagian", "memenuhi", "memenuhi", "sebagian", "memenuhi", "na", "memenuhi", "memenuhi"],
    ["memenuhi", "memenuhi", "sebagian", "memenuhi", "memenuhi", "tidak_memenuhi", "sebagian", "sebagian", "na", "na", "na", "memenuhi", "na", "sebagian", "memenuhi"],
  ];
  const recommendations = [
    "Karena Gedung Putih memiliki empat lantai tanpa lift, prioritaskan layanan dan kelas FIKOM yang aksesibel di lantai dasar. Pasang informasi layanan lantai dasar, perbaiki handrail pada seluruh tangga, dan tingkatkan akses ramp di pintu masuk.",
    "Tempatkan layanan akademik FEB yang dapat diakses di lantai dasar, lengkapi handrail di kedua sisi tangga, dan benahi ramp masuk serta penanda arah menuju layanan prioritas.",
    "Batasi cakupan audit pada dua lantai utama yang aktif. Lantai 3 kosong dan tidak dihitung sebagai area layanan. Sediakan layanan lantai dasar, perbaiki handrail, dan pastikan jalur evakuasi serta penandanya jelas.",
  ];

  for (const instIndex of [0, 1, 2]) {
    const institution = institutions[instIndex];
    const flat = zones.flatMap((z) => z.indicators.map((i) => ({ zoneId: z.id_zone, ...i })));
    const items: ScoredItem[] = flat.map((f, idx) => ({
      zoneId: f.zoneId,
      bobot: f.bobot,
      status: /lift|akses vertikal/i.test(INDICATOR_NAMES[idx]) ? "tidak_memenuhi" : patterns[instIndex][idx],
    }));
    const skor = totalScore(items, zones.map((z) => ({ zoneId: z.id_zone, bobot: z.bobot })));

    await prisma.audit.create({
      data: {
        id_institution: institution.id_institution,
        id_auditor: auditor.id_user,
        area_cakupan: instIndex === 2 ? "Gedung ChengHo, dua lantai utama aktif" : `Seluruh area aktif ${institution.nama_institusi}`,
        periode_audit: "2026-S1",
        skor_total: skor,
        status_audit: "published",
        published_at: new Date(),
        rekomendasi: recommendations[instIndex],
        responses: {
          create: flat.map((f, idx) => {
            const indicatorName = INDICATOR_NAMES[idx];
            return {
              id_indicator: f.id,
              status_nilai: items[idx].status,
              skor_item: ITEM_SCORE[items[idx].status] ?? 0,
              catatan_temuan: /lift|akses vertikal/i.test(indicatorName)
                ? `${institution.nama_institusi} tidak memiliki lift; akses lantai atas hanya melalui tangga.`
                : items[idx].status === "memenuhi"
                  ? null
                  : /handrail|tangga/i.test(indicatorName)
                    ? "Handrail perlu diperiksa dan dilengkapi pada sisi tangga yang belum memiliki pegangan menerus."
                    : "Temuan perlu ditindaklanjuti agar jalur dan fasilitas dapat digunakan secara mandiri.",
            };
          }),
        },
      },
    });
    await prisma.institution.update({
      where: { id_institution: institution.id_institution },
      data: { skor_terakhir: skor, status_kepatuhan: complianceFor(skor) },
    });
  }

  const reports = [
    { inst: 0, zone: 1, judul: "Ruang FIKOM di lantai atas tidak memiliki akses lift", lokasi: "Gedung Putih, lantai 2–4", status: "ditinjau" as const },
    { inst: 1, zone: 2, judul: "Jalur toilet dan akses masuk perlu diperbaiki", lokasi: "Gedung FEB, pintu masuk dan lantai dasar", status: "terjadwal" as const },
    { inst: 2, zone: 3, judul: "Penanda jalur evakuasi kurang terlihat", lokasi: "Gedung ChengHo, lantai 2", status: "ditinjau" as const },
    { inst: 3, zone: 1, judul: "Handrail tangga belum menerus di semua lantai", lokasi: "Gedung Teknik, lantai 1–3", status: "menunggu" as const },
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
