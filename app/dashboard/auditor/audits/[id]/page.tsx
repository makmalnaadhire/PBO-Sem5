import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AuditWizard } from "@/components/audit-wizard";
import { AuditStatusBadge } from "@/components/compliance";
import { T } from "@/components/ui-preferences";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/db";

type Params = Promise<{ id: string }>;

async function AuditEditor({ params }: { params: Params }) {
  const { id: rawId } = await params;
  if (!/^\d+$/.test(rawId)) notFound();
  const id = Number(rawId);
  const user = await requireRole(["auditor"], `/dashboard/auditor/audits/${id}`);
  const audit = await prisma.audit.findFirst({
    where: { id_audit: id, id_auditor: user.id },
    include: { institution: { select: { id_institution: true, nama_institusi: true } }, responses: true },
  });
  if (!audit) notFound();

  const [zones, indicators, reports] = await Promise.all([
    prisma.auditZone.findMany({ orderBy: [{ urutan_tahap: "asc" }, { id_zone: "asc" }] }),
    prisma.checklistIndicator.findMany({ where: { status_aktif: true }, include: { zone: true } }),
    prisma.publicReport.findMany({
      where: {
        id_institution: audit.id_institution,
        OR: [
          { id_audit: id },
          { id_audit: null, status_laporan: { in: ["menunggu", "ditinjau", "terjadwal"] } },
        ],
      },
      include: { zone: { select: { nama_zona: true } }, _count: { select: { confirmations: true } } },
      orderBy: [{ confirmations: { _count: "desc" } }, { created_at: "asc" }],
    }),
  ]);
  const responseByIndicator = new Map(audit.responses.map((response) => [response.id_indicator, response]));

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <Link href="/dashboard/auditor" className="group -ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-control px-2 text-sm font-semibold text-brand-ink underline underline-offset-4 hover:bg-brand-soft"><svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 3.5 5.5 8l4.5 4.5" /></svg><T id="Workspace auditor" en="Auditor workspace" /></Link>
      <p className="mt-3 flex items-center gap-2 text-sm text-text-muted">Audit #{audit.id_audit} <AuditStatusBadge published={audit.status_audit !== "draft"} /></p>
      <AuditWizard
        auditId={audit.id_audit}
        institutionId={audit.institution.id_institution}
        institutionName={audit.institution.nama_institusi}
        area={audit.area_cakupan}
        period={audit.periode_audit}
        publishedScore={Number(audit.skor_total)}
        recommendation={audit.rekomendasi ?? ""}
        published={audit.status_audit === "published"}
        zones={zones.map((zone) => ({
          id: zone.id_zone,
          name: zone.nama_zona,
          description: zone.deskripsi,
          weight: Number(zone.bobot_zona),
          stage: zone.urutan_tahap,
          indicators: indicators
            .filter((indicator) => indicator.id_zone === zone.id_zone)
            .sort((a, b) => a.id_indicator - b.id_indicator)
            .map((indicator) => {
              const response = responseByIndicator.get(indicator.id_indicator);
              return {
                id: indicator.id_indicator,
                name: indicator.nama_indikator,
                description: indicator.deskripsi,
                zoneId: zone.id_zone,
                zoneName: zone.nama_zona,
                itemWeight: Number(indicator.bobot_indikator),
                status: response?.status_nilai ?? "",
                note: response?.catatan_temuan ?? "",
                photo: response?.foto_bukti_url ?? null,
              };
            }),
        }))}
        linkedReports={reports.map((report) => ({
          id: report.id_report,
          title: report.judul_kendala,
          zone: report.zone.nama_zona,
          location: report.detail_lokasi,
          status: report.status_laporan,
          confirmations: report._count.confirmations,
          selected: report.id_audit === audit.id_audit,
        }))}
      />
    </main>
  );
}

export default function AuditPage({ params }: PageProps<"/dashboard/auditor/audits/[id]">) {
  return <Suspense fallback={<main className="mx-auto max-w-7xl px-4 py-8"><p role="status"><T id="Memuat sesi audit..." en="Loading audit session..." /></p></main>}><AuditEditor params={params as Params} /></Suspense>;
}
