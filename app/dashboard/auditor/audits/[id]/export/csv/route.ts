import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { complianceFor } from "@/lib/scoring";

type Params = Promise<{ id: string }>;

function csvCell(value: unknown) {
  let text = value == null ? "" : String(value);
  if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export async function GET(_request: Request, { params }: { params: Params }) {
  const { id: rawId } = await params;
  if (!/^\d+$/.test(rawId)) return new Response("Audit tidak ditemukan", { status: 404 });
  const user = await requireRole(["auditor"], `/dashboard/auditor/audits/${rawId}`);
  const audit = await prisma.audit.findFirst({
    where: { id_audit: Number(rawId), id_auditor: user.id, status_audit: "published" },
    include: {
      institution: { select: { nama_institusi: true } },
      auditor: { select: { nama: true } },
      responses: { include: { indicator: { include: { zone: true } } }, orderBy: { id_response: "asc" } },
    },
  });
  if (!audit) return new Response("Audit tidak ditemukan", { status: 404 });

  const header = ["Institusi", "Auditor", "Cakupan Area", "Periode", "Tanggal Publikasi", "Skor Total", "Status Kepatuhan", "Zona", "Indikator", "Bobot Indikator", "Status Penilaian", "Skor Item", "Catatan Temuan", "Foto Bukti"];
  const rows = audit.responses.map((response) => [
    audit.institution.nama_institusi,
    audit.auditor.nama,
    audit.area_cakupan,
    audit.periode_audit,
    audit.published_at?.toISOString(),
    Number(audit.skor_total).toFixed(2),
    complianceFor(Number(audit.skor_total)),
    response.indicator.zone.nama_zona,
    response.indicator.nama_indikator,
    Number(response.indicator.bobot_indikator),
    response.status_nilai,
    Number(response.skor_item),
    response.catatan_temuan,
    response.foto_bukti_url,
  ]);
  const csv = `\uFEFF${[header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n")}`;
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="edutrax-audit-${audit.id_audit}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
