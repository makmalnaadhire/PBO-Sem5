import "server-only";
import { prisma } from "./db";
import { availableFacilities, type FacilityKey } from "./facilities";
import { TYPE_LABEL, TYPE_LABEL_EN, type InstitutionType } from "./labels";
import { localizeCampusText } from "./localization";
import { zoneScore, type Compliance, type ResponseValue } from "./scoring";

export type DirectoryFilters = {
  q: string;
  jenis: InstitutionType | "";
  status: Compliance | "";
  fasilitas: string[];
};

export type DirectoryItem = {
  id: number;
  nama: string;
  jenis: InstitutionType;
  wilayah: string;
  skor: number;
  status: Compliance;
  audited: boolean;
  auditTerakhir: Date | null;
  fasilitas: FacilityKey[];
  saved: boolean;
};

export async function getDirectory(filters: DirectoryFilters, userId: number | null = null): Promise<DirectoryItem[]> {
  const rows = await prisma.institution.findMany({
    where: { status_aktif: true },
    orderBy: { nama_institusi: "asc" },
    include: {
      audits: {
        where: { status_audit: "published" },
        orderBy: { published_at: "desc" },
        take: 1,
        include: { responses: { include: { indicator: true } } },
      },
      saved_institutions: userId
        ? { where: { id_user: userId }, select: { id_saved: true } }
        : false,
    },
  });

  const q = filters.q.trim().toLowerCase();

  return rows
    .map<DirectoryItem>((r) => {
      const audit = r.audits[0];
      return {
        id: r.id_institution,
        nama: r.nama_institusi,
        jenis: r.jenis_institusi,
        wilayah: r.lokasi_wilayah,
        skor: Number(r.skor_terakhir),
        status: r.status_kepatuhan,
        audited: !!audit,
        auditTerakhir: audit?.published_at ?? null,
        fasilitas: audit ? availableFacilities(audit.responses) : [],
        saved: Array.isArray(r.saved_institutions) && r.saved_institutions.length > 0,
      };
    })
    .filter((i) => {
      if (filters.jenis && i.jenis !== filters.jenis) return false;
      if (filters.status && (!i.audited || i.status !== filters.status)) return false;
      if (q) {
        const haystack = `${i.nama} ${i.wilayah} ${localizeCampusText(i.wilayah, "en")} ${TYPE_LABEL[i.jenis]} ${TYPE_LABEL_EN[i.jenis]}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return filters.fasilitas.every((f) => i.fasilitas.includes(f as FacilityKey));
    });
}

export type ZoneBreakdown = {
  id: number;
  nama: string;
  bobot: number;
  skor: number | null;
  items: {
    id: number;
    nama: string;
    status: ResponseValue;
    catatan: string | null;
  }[];
};

export type PublicReportItem = {
  id: number;
  idPelapor: number;
  judul: string;
  zona: string;
  lokasi: string;
  deskripsi: string;
  foto: string;
  status: string;
  tanggal: Date;
  konfirmasi: number;
  dikonfirmasiSaya: boolean;
};

export async function getInstitutionDetail(id: number, userId: number | null) {
  const institution = await prisma.institution.findFirst({
    where: { id_institution: id, status_aktif: true },
    include: {
      audits: {
        where: { status_audit: "published" },
        orderBy: { published_at: "desc" },
        take: 1,
        include: {
          auditor: { select: { nama: true } },
          responses: { include: { indicator: true } },
        },
      },
    },
  });
  if (!institution) return null;

  const zones = await prisma.auditZone.findMany({ orderBy: { urutan_tahap: "asc" } });
  const audit = institution.audits[0] ?? null;

  const breakdown: ZoneBreakdown[] = zones.map((z) => {
    const responses = (audit?.responses ?? []).filter((r) => r.indicator.id_zone === z.id_zone);
    const skor = zoneScore(
      responses.map((r) => ({
        zoneId: z.id_zone,
        bobot: Number(r.indicator.bobot_indikator),
        status: r.status_nilai,
      })),
    );
    return {
      id: z.id_zone,
      nama: z.nama_zona,
      bobot: Number(z.bobot_zona),
      skor,
      items: responses.map((r) => ({
        id: r.id_indicator,
        nama: r.indicator.nama_indikator,
        status: r.status_nilai,
        catatan: r.catatan_temuan,
      })),
    };
  });

  const reports = await prisma.publicReport.findMany({
    where: {
      id_institution: id,
      status_laporan: { in: ["ditinjau", "terjadwal", "selesai"] },
    },
    include: {
      zone: true,
      _count: { select: { confirmations: true } },
      confirmations: userId ? { where: { id_user: userId }, select: { id_user: true } } : false,
    },
    orderBy: [{ confirmations: { _count: "desc" } }, { created_at: "desc" }],
  });

  const saved = userId
    ? await prisma.savedInstitution.findUnique({
        where: { id_user_id_institution: { id_user: userId, id_institution: id } },
      })
    : null;

  return {
    id: institution.id_institution,
    nama: institution.nama_institusi,
    jenis: institution.jenis_institusi as InstitutionType,
    wilayah: institution.lokasi_wilayah,
    alamat: institution.alamat_lengkap,
    skor: Number(institution.skor_terakhir),
    status: institution.status_kepatuhan as Compliance,
    saved: !!saved,
    audit: audit && {
      id: audit.id_audit,
      area: audit.area_cakupan,
      periode: audit.periode_audit,
      auditor: audit.auditor.nama,
      publishedAt: audit.published_at,
      rekomendasi: audit.rekomendasi,
    },
    fasilitas: audit ? availableFacilities(audit.responses) : [],
    zones: breakdown,
    reports: reports.map<PublicReportItem>((r) => ({
      id: r.id_report,
      idPelapor: r.id_user,
      judul: r.judul_kendala,
      zona: r.zone.nama_zona,
      lokasi: r.detail_lokasi,
      deskripsi: r.deskripsi,
      foto: r.foto_bukti_url,
      status: r.status_laporan,
      tanggal: r.created_at,
      konfirmasi: r._count.confirmations,
      dikonfirmasiSaya: Array.isArray(r.confirmations) && r.confirmations.length > 0,
    })),
  };
}
