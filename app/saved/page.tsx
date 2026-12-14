import Link from "next/link";
import { Suspense } from "react";
import { ComplianceBadge, ScoreBar, StatusIcon } from "@/components/compliance";
import { SavedInstitutionButton } from "@/components/saved-institution-button";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { formatScore, TYPE_LABEL, TYPE_LABEL_EN } from "@/lib/labels";
import { LocalizedDate, LocalizedText, T } from "@/components/ui-preferences";

async function SavedInstitutions() {
  const user = await requireRole(["public_user"], "/saved");
  const saved = await prisma.savedInstitution.findMany({
    where: { id_user: user.id },
    include: {
      institution: {
        include: {
          audits: {
            where: { status_audit: "published" },
            orderBy: { published_at: "desc" },
            take: 1,
          },
        },
      },
    },
    orderBy: { created_at: "desc" },
  });

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl"><T id="Gedung Kampus Tersimpan" en="Saved Campus Buildings" /></h1>
      <p className="mt-2 text-text-muted"><T id="Daftar gedung kampus yang Anda simpan untuk memantau informasi auditnya." en="Campus buildings saved to monitor audit updates." /></p>
      {saved.length === 0 ? (
        <div className="mt-6 rounded-card border border-dashed border-border-strong bg-surface p-8 text-center text-text-muted">
          <p><T id="Belum ada gedung tersimpan. Simpan gedung dari direktori atau halaman detailnya." en="No saved buildings yet. Save one from the directory or its detail page." /></p>
          <Link href="/" className="mt-4 inline-flex min-h-11 items-center rounded-control bg-brand px-4 text-sm font-semibold text-on-brand hover:bg-brand-hover">
            <T id="Lihat gedung kampus" en="Browse campus buildings" />
          </Link>
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {saved.map(({ institution }) => {
            const audit = institution.audits[0];
            return (
              <li key={institution.id_institution} className="flex flex-col rounded-card border border-border bg-surface p-card shadow-card">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-text-muted"><T id={TYPE_LABEL[institution.jenis_institusi]} en={TYPE_LABEL_EN[institution.jenis_institusi]} /></p>
                    <h2 className="text-xl leading-snug font-bold">
                      <Link href={`/institutions/${institution.id_institution}`} className="inline-flex min-h-11 min-w-11 items-center rounded-control underline-offset-4 hover:underline">{institution.nama_institusi}</Link>
                    </h2>
                    <p className="text-sm text-text-muted"><LocalizedText text={institution.lokasi_wilayah} /></p>
                  </div>
                  <ComplianceBadge status={institution.status_kepatuhan} audited={!!audit} />
                </div>
                <div className="mt-4 mb-4">
                  {audit ? (
                    <>
                      <div className="mb-2 flex items-baseline justify-between">
                        <span className="text-sm text-text-muted"><T id="Skor" en="Score" /></span>
                        <span className="text-2xl font-extrabold">{formatScore(Number(institution.skor_terakhir))}<span className="text-sm font-semibold text-text-muted">/100</span></span>
                      </div>
                      <ScoreBar score={Number(institution.skor_terakhir)} label={{ id: `Skor kepatuhan ${institution.nama_institusi}`, en: `Compliance score ${institution.nama_institusi}` }} />
                      <p className="mt-1 text-xs text-text-muted"><T id="Audit" en="Audit" /> <LocalizedDate date={audit.published_at} /></p>
                    </>
                  ) : (
                    <p className="flex items-center gap-2 rounded-control border border-dashed border-border-strong bg-surface-muted px-3 py-2.5 text-sm text-text-muted"><StatusIcon status="belum" /><T id="Belum ada audit resmi." en="No official audit yet." /></p>
                  )}
                </div>
                <div className="mt-auto flex flex-wrap items-start gap-2 border-t border-border pt-4">
                  <Link href={`/institutions/${institution.id_institution}`} className="inline-flex min-h-11 items-center rounded-control bg-brand px-4 text-sm font-semibold text-on-brand hover:bg-brand-hover"><T id="Lihat detail" en="View details" /><span className="sr-only"> {institution.nama_institusi}</span></Link>
                  <SavedInstitutionButton institutionId={institution.id_institution} initialSaved />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}

export default function SavedPage() {
  return <Suspense fallback={<main className="mx-auto max-w-4xl px-4 py-8"><p role="status"><T id="Memuat gedung tersimpan..." en="Loading saved buildings..." /></p></main>}><SavedInstitutions /></Suspense>;
}
