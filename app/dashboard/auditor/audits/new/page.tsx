import Link from "next/link";
import { Suspense } from "react";
import { NewAuditForm } from "@/components/new-audit-form";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { Icon } from "@/components/icons";
import { T } from "@/components/ui-preferences";

async function NewAuditSetup() {
  await requireRole(["auditor"], "/dashboard/auditor/audits/new");
  const [institutions, reports] = await Promise.all([
    prisma.institution.findMany({ where: { status_aktif: true }, orderBy: { nama_institusi: "asc" }, select: { id_institution: true, nama_institusi: true, lokasi_wilayah: true } }),
    prisma.publicReport.findMany({
      where: { status_laporan: { in: ["menunggu", "ditinjau", "terjadwal"] }, id_audit: null },
      include: { institution: { select: { nama_institusi: true } }, zone: { select: { nama_zona: true } }, _count: { select: { confirmations: true } } },
      orderBy: [{ confirmations: { _count: "desc" } }, { created_at: "asc" }],
    }),
  ]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <Link href="/dashboard/auditor" className="group -ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-control px-2 text-base font-semibold text-brand-ink underline underline-offset-4 hover:bg-brand-soft"><Icon name="arrowBack" className="size-5" /><T id="Kembali ke workspace" en="Back to workspace" /></Link>
      <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-4xl"><T id="Buat Audit Baru" en="Create New Audit" /></h1>
      <p className="mt-1 text-base text-text-muted"><T id="Pilih gedung, cakupan, periode, dan laporan publik yang akan ditindaklanjuti." en="Choose the building, scope, period, and public reports to address." /></p>
      <NewAuditForm
        institutions={institutions.map((item) => ({ id: item.id_institution, name: item.nama_institusi, location: item.lokasi_wilayah }))}
        reports={reports.map((item) => ({
          id: item.id_report,
          institutionId: item.id_institution,
          title: item.judul_kendala,
          institution: item.institution.nama_institusi,
          zone: item.zone.nama_zona,
          location: item.detail_lokasi,
          confirmations: item._count.confirmations,
        }))}
      />
    </main>
  );
}

export default function NewAuditPage() {
  return <Suspense fallback={<main className="mx-auto max-w-7xl px-4 py-8"><p role="status"><T id="Memuat form audit..." en="Loading audit form..." /></p></main>}><NewAuditSetup /></Suspense>;
}
