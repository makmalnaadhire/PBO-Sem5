import Link from "next/link";
import { Suspense } from "react";
import { NewAuditForm } from "@/components/new-audit-form";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/db";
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
    <main className="mx-auto max-w-4xl px-4 py-8">
      <Link href="/dashboard/auditor" className="group -ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-control px-2 text-sm font-semibold text-brand-ink underline underline-offset-4 hover:bg-brand-soft"><svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 3.5 5.5 8l4.5 4.5" /></svg><T id="Kembali ke workspace" en="Back to workspace" /></Link>
      <p className="mt-3 text-xs font-bold uppercase tracking-[0.12em] text-brand-ink"><T id="Tahap 1 dari 4" en="Step 1 of 4" /></p>
      <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl"><T id="Setup Audit" en="Audit Setup" /></h1>
      <p className="mt-1 text-sm text-text-muted"><T id="Pilih institusi, cakupan, periode, dan laporan publik yang akan ditindaklanjuti." en="Choose the institution, scope, period, and public reports to address." /></p>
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
  return <Suspense fallback={<main className="mx-auto max-w-4xl px-4 py-8"><p role="status"><T id="Memuat form audit..." en="Loading audit form..." /></p></main>}><NewAuditSetup /></Suspense>;
}
