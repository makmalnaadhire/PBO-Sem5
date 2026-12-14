import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/icons";
import { ReportCard } from "@/components/report-card";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { LocalizedDate, LocalizedText, T } from "@/components/ui-preferences";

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
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl"><T id="Laporan Saya" en="My Reports" /></h1>
      <p className="mt-2 text-base text-text-muted"><T id="Pantau perkembangan laporan kendala yang pernah Anda kirim." en="Track the progress of barriers you have reported." /></p>
      {reports.length === 0 ? (
        <div className="mt-6 rounded-card border border-dashed border-outline bg-surface p-8 text-center text-base text-text-muted">
          <Icon name="report" className="mx-auto size-8 text-brand-ink" />
          <p className="mt-2"><T id="Anda belum mengirim laporan kendala. Buka halaman detail gedung untuk membuat laporan." en="You have not submitted a report yet. Open a campus building detail page to create one." /></p>
          <Link href="/" className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-control bg-brand px-4 text-base font-semibold text-on-brand hover:bg-brand-hover">
            <T id="Lihat gedung kampus" en="Browse campus buildings" />
            <Icon name="arrowForward" className="size-5" />
          </Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {reports.map((report) => (
            <ReportCard
              key={report.id_report}
              titleLevel="h2"
              title={report.judul_kendala}
              status={report.status_laporan}
              photo={report.foto_bukti_url}
              description={report.deskripsi}
              meta={<><T id="Dilaporkan" en="Reported" /> <LocalizedDate date={report.created_at} /></>}
              actions={
                <Link href={`/institutions/${report.institution.id_institution}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-control px-2 -ml-2 text-base font-semibold text-brand-ink underline underline-offset-4 hover:bg-brand-soft">
                  <Icon name="apartment" className="size-5" />
                  {report.institution.nama_institusi}
                </Link>
              }
            >
              <p className="mt-2 text-base text-text-muted"><LocalizedText text={report.zone.nama_zona} /> · <LocalizedText text={report.detail_lokasi} /></p>
              {report.status_laporan === "ditolak" && report.alasan_tolak && (
                <p className="mt-4 flex gap-2 rounded-control border-l-4 border-status-gagal-border bg-status-gagal-bg p-3 text-base text-status-gagal">
                  <Icon name="cancel" className="mt-0.5 size-5" />
                  <span><span className="font-bold"><T id="Alasan penolakan:" en="Reason for rejection:" /></span> {report.alasan_tolak}</span>
                </p>
              )}
            </ReportCard>
          ))}
        </ul>
      )}
    </main>
  );
}

export default function MyReportsPage() {
  return <Suspense fallback={<main className="mx-auto max-w-5xl px-4 py-8"><p role="status"><T id="Memuat riwayat laporan..." en="Loading report history..." /></p></main>}><ReportHistory /></Suspense>;
}
