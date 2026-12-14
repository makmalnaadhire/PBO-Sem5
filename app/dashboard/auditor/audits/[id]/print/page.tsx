import Link from "next/link";
import { Icon } from "@/components/icons";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EvidenceImage } from "@/components/evidence-image";
import { PrintButton } from "@/components/print-button";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { COMPLIANCE_LABEL, COMPLIANCE_LABEL_EN, formatScore, RESPONSE_CLASS, RESPONSE_LABEL, RESPONSE_LABEL_EN } from "@/lib/labels";
import { LocalizedDate, LocalizedNote, LocalizedText, T } from "@/components/ui-preferences";
import { complianceFor } from "@/lib/scoring";

type Params = Promise<{ id: string }>;

async function PrintableAudit({ params }: { params: Params }) {
  const { id: rawId } = await params;
  if (!/^\d+$/.test(rawId)) notFound();
  const user = await requireRole(["auditor"], `/dashboard/auditor/audits/${rawId}/print`);
  const audit = await prisma.audit.findFirst({
    where: { id_audit: Number(rawId), id_auditor: user.id, status_audit: "published" },
    include: {
      institution: true,
      auditor: { select: { nama: true } },
      responses: { include: { indicator: { include: { zone: true } } }, orderBy: { id_response: "asc" } },
    },
  });
  if (!audit) notFound();
  const status = complianceFor(Number(audit.skor_total));
  const grouped = new Map<number, { name: string; weight: number; items: typeof audit.responses }>();
  for (const response of audit.responses) {
    const zone = response.indicator.zone;
    const entry = grouped.get(zone.id_zone) ?? { name: zone.nama_zona, weight: Number(zone.bobot_zona), items: [] };
    entry.items.push(response);
    grouped.set(zone.id_zone, entry);
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 text-text">
      <div data-print-hide className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link href={`/dashboard/auditor/audits/${audit.id_audit}`} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-control px-2 text-base font-semibold text-brand-ink underline underline-offset-4 hover:bg-brand-soft"><Icon name="arrowBack" className="size-5" /><T id="Kembali ke audit" en="Back to audit" /></Link>
        <PrintButton />
      </div>
      <header className="border-b-2 border-border-strong pb-5">
        <p className="text-sm font-bold uppercase tracking-widest">EduTrax · <T id="Laporan Audit Resmi" en="Official Audit Report" /></p>
        <h1 className="mt-2 text-3xl font-extrabold">{audit.institution.nama_institusi}</h1>
        <p className="mt-1"><LocalizedText text={audit.institution.alamat_lengkap} /></p>
        <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          <div><dt className="font-bold"><T id="Cakupan" en="Scope" /></dt><dd><LocalizedText text={audit.area_cakupan} /></dd></div>
          <div><dt className="font-bold"><T id="Periode" en="Period" /></dt><dd>{audit.periode_audit}</dd></div>
          <div><dt className="font-bold">Auditor</dt><dd>{audit.auditor.nama}</dd></div>
          <div><dt className="font-bold"><T id="Tanggal publikasi" en="Publication date" /></dt><dd><LocalizedDate date={audit.published_at} /></dd></div>
        </dl>
      </header>
      <section className="mt-5 rounded-control border border-border p-4">
        <p className="text-sm font-semibold"><T id="Skor Kepatuhan Total" en="Total Compliance Score" /></p>
        <p className="text-4xl font-extrabold">{formatScore(Number(audit.skor_total))}<span className="text-lg">/100</span></p>
        <p className="font-bold">Status: <T id={COMPLIANCE_LABEL[status]} en={COMPLIANCE_LABEL_EN[status]} /></p>
      </section>
      {[...grouped.entries()].map(([zoneId, zone]) => (
        <section key={zoneId} className="mt-6">
          <h2 className="border-b border-border-strong pb-2 text-xl font-bold"><LocalizedText text={zone.name} /> <span className="text-sm font-normal">· <T id="bobot" en="weight" /> {formatScore(zone.weight)}%</span></h2>
          <ul className="mt-3 space-y-3">
            {zone.items.map((response) => (
              <li key={response.id_response} className="rounded-control border border-border p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="font-bold"><LocalizedText text={response.indicator.nama_indikator} /></h3>
                  <span className={`rounded-full border px-2 py-0.5 text-xs font-bold ${RESPONSE_CLASS[response.status_nilai]}`}><T id={RESPONSE_LABEL[response.status_nilai]} en={RESPONSE_LABEL_EN[response.status_nilai]} /></span>
                </div>
                <p className="mt-1 text-sm"><T id="Skor item" en="Item score" />: {formatScore(Number(response.skor_item))} · <T id="Bobot indikator" en="Indicator weight" />: {formatScore(Number(response.indicator.bobot_indikator))}%</p>
                {response.catatan_temuan && <p className="mt-2 text-sm"><T id="Catatan:" en="Note:" /> <LocalizedNote text={response.catatan_temuan} /></p>}
                {response.foto_bukti_url && <EvidenceImage src={response.foto_bukti_url} alt={{ id: `Foto bukti ${response.indicator.nama_indikator}`, en: `Evidence photo ${response.indicator.nama_indikator}` }} width={480} height={320} className="mt-2 max-h-56 w-auto rounded-control object-contain" />}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {audit.rekomendasi && <section className="mt-6 border-t border-border-strong pt-4"><h2 className="text-lg font-bold"><T id="Rekomendasi Auditor" en="Auditor Recommendations" /></h2><p className="mt-2 whitespace-pre-wrap"><LocalizedText text={audit.rekomendasi} /></p></section>}
      <footer className="mt-8 border-t border-border pt-3 text-xs text-text-muted"><T id="Dokumen ini dihasilkan oleh EduTrax dan merekam hasil audit yang telah dipublikasikan." en="This document was generated by EduTrax and records the published audit results." /></footer>
    </main>
  );
}

export default function PrintableAuditPage({ params }: PageProps<"/dashboard/auditor/audits/[id]/print">) {
  return <Suspense fallback={<main className="mx-auto max-w-4xl px-4 py-8"><p role="status"><T id="Memuat laporan audit..." en="Loading audit report..." /></p></main>}><PrintableAudit params={params as Params} /></Suspense>;
}
