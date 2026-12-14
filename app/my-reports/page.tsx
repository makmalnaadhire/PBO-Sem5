import Link from "next/link";
import { Suspense } from "react";
import { EvidenceImage } from "@/components/evidence-image";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { LocalizedDate, LocalizedText, T } from "@/components/ui-preferences";
import { ReportStatusBadge } from "@/components/compliance";
import { Icon } from "@/components/icons";

async function ReportHistory() {
  const user = await requireRole(["public_user"], "/my-reports");
  const reports = await prisma.publicReport.findMany({
    where: { id_user: user.id },
    include: {
      institution: { select: { id_institution: true, nama_institusi: true } },
      zone: { select: { nama_zona: true } },
    },
    orderBy: { created_at: "desc" },
  });

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl"><T id="Laporan Saya" en="My Reports" /></h1>
      <p className="mt-2 text-text-muted"><T id="Pantau perkembangan laporan kendala yang pernah Anda kirim." en="Track the progress of barriers you have reported." /></p>
      {reports.length === 0 ? (
        <div className="mt-6 rounded-card border border-dashed border-border-strong bg-surface p-8 text-center text-text-muted">
          <p><T id="Anda belum mengirim laporan kendala. Buka halaman detail gedung untuk membuat laporan." en="You have not submitted a report yet. Open a campus building detail page to create one." /></p>
          <Link href="/" className="mt-4 inline-flex min-h-11 items-center rounded-control bg-brand px-4 text-sm font-semibold text-on-brand hover:bg-brand-hover">
            <T id="Lihat gedung kampus" en="Browse campus buildings" />
          </Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {reports.map((report) => (
            <li key={report.id_report} className="grid gap-5 rounded-card border border-border bg-surface p-card shadow-card sm:grid-cols-[12rem_1fr]">
              <div className="relative aspect-[3/2] overflow-hidden rounded-control border border-border bg-surface-muted">
                <EvidenceImage
                  src={report.foto_bukti_url}
                  alt={{ id: `Foto bukti: ${report.judul_kendala}`, en: `Evidence photo: ${report.judul_kendala}` }}
                  width={320}
                  height={210}
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 className="text-lg leading-snug font-bold">{report.judul_kendala}</h2>
                  <ReportStatusBadge status={report.status_laporan} />
                </div>
                <p className="text-sm">
                  <Link href={`/institutions/${report.institution.id_institution}`} className="-ml-1 inline-flex min-h-11 min-w-11 items-center rounded-control px-1 font-semibold text-brand-ink underline underline-offset-4 hover:bg-brand-soft">
                    {report.institution.nama_institusi}
                  </Link>
                </p>
                <p className="text-sm text-text-muted"><LocalizedText text={report.zone.nama_zona} /> · <LocalizedText text={report.detail_lokasi} /></p>
                <p className="mt-1 text-xs text-text-muted"><T id="Dilaporkan" en="Reported" /> <LocalizedDate date={report.created_at} /></p>
                <p className="mt-3 text-sm">{report.deskripsi}</p>
                {report.status_laporan === "ditolak" && report.alasan_tolak && (
                  <p className="mt-4 flex gap-2 rounded-control border-l-4 border-status-gagal-border bg-status-gagal-bg p-3 text-sm text-status-gagal">
                    <Icon name="cancel" className="mt-0.5 size-4" />
                    <span><span className="font-bold"><T id="Alasan penolakan:" en="Reason for rejection:" /></span> {report.alasan_tolak}</span>
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

export default function MyReportsPage() {
  return <Suspense fallback={<main className="mx-auto max-w-4xl px-4 py-8"><p role="status"><T id="Memuat riwayat laporan..." en="Loading report history..." /></p></main>}><ReportHistory /></Suspense>;
}
