import Link from "next/link";
import { Suspense } from "react";
import { AuditStatusBadge, ReportStatusBadge } from "@/components/compliance";
import { Icon } from "@/components/icons";
import { EvidenceImage } from "@/components/evidence-image";
import { ReportReviewForm } from "@/components/report-review-form";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { formatScore, REPORT_STATUS_LABEL, REPORT_STATUS_LABEL_EN, TYPE_LABEL, TYPE_LABEL_EN } from "@/lib/labels";
import { LocalizedDate, LocalizedText, T } from "@/components/ui-preferences";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const REPORT_STATUSES = ["menunggu", "ditinjau", "terjadwal", "selesai", "ditolak", "arsip"] as const;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

async function AuditorWorkspace({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireRole(["auditor"], "/dashboard/auditor");
  const query = await searchParams;
  const filterStatus = first(query.status) ?? "";
  const validStatus = REPORT_STATUSES.includes(filterStatus as (typeof REPORT_STATUSES)[number]) ? filterStatus : "";

  const [summary, audits, reports] = await Promise.all([
    prisma.audit.groupBy({ by: ["status_audit"], where: { id_auditor: user.id }, _count: { _all: true } }),
    prisma.audit.findMany({
      where: { id_auditor: user.id },
      include: { institution: { select: { id_institution: true, nama_institusi: true } } },
      orderBy: { id_audit: "desc" },
      take: 8,
    }),
    prisma.publicReport.findMany({
      where: validStatus ? { status_laporan: validStatus as (typeof REPORT_STATUSES)[number] } : { status_laporan: { not: "arsip" } },
      include: {
        institution: { select: { id_institution: true, nama_institusi: true, jenis_institusi: true } },
        zone: { select: { nama_zona: true } },
        _count: { select: { confirmations: true } },
      },
      orderBy: [{ confirmations: { _count: "desc" } }, { created_at: "asc" }],
      take: 40,
    }),
  ]);
  const draftCount = summary.find((item) => item.status_audit === "draft")?._count._all ?? 0;
  const publishedCount = summary.find((item) => item.status_audit === "published")?._count._all ?? 0;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-brand-ink"><T id="Workspace Auditor" en="Auditor Workspace" /></p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl"><T id="Selamat datang," en="Welcome," /> {user.nama}</h1>
          <p className="mt-1 text-text-muted"><T id="Kelola laporan publik dan audit aksesibilitas fisik." en="Manage public reports and physical accessibility audits." /></p>
        </div>
        <Link href="/dashboard/auditor/audits/new" className="inline-flex min-h-11 items-center rounded-control bg-brand px-4 text-sm font-semibold text-on-brand hover:bg-brand-hover px-5"><T id="Buat Audit Baru" en="Create New Audit" /></Link>
      </div>

      <section aria-labelledby="audit-summary-label" className="mt-6 grid gap-4 sm:grid-cols-2">
        <span id="audit-summary-label" className="sr-only"><T id="Ringkasan audit" en="Audit summary" /></span>
        <article className="rounded-card border border-border bg-surface p-card shadow-card">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-text-muted"><Icon name="edit" /><T id="Audit Draft" en="Draft Audits" /></p>
          <p className="mt-1 text-3xl font-extrabold">{draftCount}</p>
        </article>
        <article className="rounded-card border border-border bg-surface p-card shadow-card">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-text-muted"><Icon name="checkCircle" /><T id="Audit Published" en="Published Audits" /></p>
          <p className="mt-1 text-3xl font-extrabold">{publishedCount}</p>
        </article>
      </section>

      <section aria-labelledby="audit-terakhir" className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="audit-terakhir" className="text-xl font-bold"><T id="Audit Saya" en="My Audits" /></h2>
            <p className="mt-1 text-sm text-text-muted"><T id="Draft dapat dilanjutkan, audit terbit dapat diekspor." en="Drafts can be resumed; published audits can be exported." /></p>
          </div>
        </div>
        {audits.length === 0 ? (
          <p className="mt-3 rounded-card border border-dashed border-border-strong bg-surface p-6 text-center text-text-muted"><T id="Belum ada sesi audit." en="No audit sessions yet." /></p>
        ) : (
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {audits.map((audit) => (
              <li key={audit.id_audit} className="flex flex-col rounded-card border border-border bg-surface p-card shadow-card">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold">{audit.institution.nama_institusi}</h3>
                    <p className="mt-1 text-sm text-text-muted"><LocalizedText text={audit.area_cakupan} /> · {audit.periode_audit}</p>
                  </div>
                  <AuditStatusBadge published={audit.status_audit === "published"} />
                </div>
                <p className="mt-3 mb-4 text-sm"><T id="Skor" en="Score" /> <strong>{formatScore(Number(audit.skor_total))}</strong>/100{audit.published_at && <> · <LocalizedDate date={audit.published_at} /></>}</p>
                <div className="mt-auto flex flex-wrap gap-2 border-t border-border pt-4">
                  <Link href={`/dashboard/auditor/audits/${audit.id_audit}`} className="inline-flex min-h-11 items-center rounded-control border border-brand-ink px-4 text-sm font-semibold text-brand-ink hover:bg-brand-soft">{audit.status_audit === "draft" ? <T id="Lanjutkan Draft" en="Resume Draft" /> : <T id="Lihat Audit" en="View Audit" />}</Link>
                  {audit.status_audit === "published" && <Link href={`/dashboard/auditor/audits/${audit.id_audit}/export/csv`} className="inline-flex min-h-11 items-center rounded-control border border-border-strong px-4 text-sm font-semibold hover:bg-surface-muted"><T id="Unduh CSV" en="Download CSV" /></Link>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="antrean-laporan" className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="antrean-laporan" className="text-xl font-bold"><T id="Antrean Laporan Publik" en="Public Report Queue" /></h2>
            <p className="mt-1 text-sm text-text-muted"><T id="Prioritas berdasarkan jumlah konfirmasi terbanyak." en="Prioritized by most confirmations." /></p>
          </div>
          <form method="get" action="/dashboard/auditor" className="flex flex-wrap items-center gap-2">
            <label htmlFor="report-status" className="text-sm font-semibold"><T id="Filter status" en="Filter status" /></label>
            <select id="report-status" name="status" defaultValue={validStatus} className="min-h-11 rounded-control border border-border-strong bg-surface px-3 text-sm">
              <option value=""><T id="Semua kecuali arsip" en="All except archived" /></option>
              {REPORT_STATUSES.map((status) => <option key={status} value={status}><T id={REPORT_STATUS_LABEL[status]} en={REPORT_STATUS_LABEL_EN[status]} /></option>)}
            </select>
            <button type="submit" className="inline-flex min-h-11 items-center rounded-control border border-border-strong px-4 text-sm font-semibold hover:bg-surface-muted"><T id="Filter" en="Apply" /></button>
          </form>
        </div>
        {reports.length === 0 ? (
          <p className="mt-3 rounded-card border border-dashed border-border-strong bg-surface p-6 text-center text-text-muted"><T id="Tidak ada laporan pada status ini." en="No reports with this status." /></p>
        ) : (
          <ul className="mt-4 space-y-4">
            {reports.map((report) => (
              <li key={report.id_report} className="grid gap-5 rounded-card border border-border bg-surface p-card shadow-card md:grid-cols-[15rem_1fr]">
                <div className="overflow-hidden rounded-control border border-border bg-surface-muted">
                  <EvidenceImage src={report.foto_bukti_url} alt={{ id: `Foto bukti: ${report.judul_kendala}`, en: `Evidence photo: ${report.judul_kendala}` }} width={480} height={320} className="h-48 w-full object-cover" />
                </div>
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="text-lg leading-snug font-bold">{report.judul_kendala}</h3>
                    <ReportStatusBadge status={report.status_laporan} />
                  </div>
                  <p className="text-sm">
                    <Link href={`/institutions/${report.institution.id_institution}`} className="-ml-1 inline-flex min-h-11 min-w-11 items-center rounded-control px-1 font-semibold text-brand-ink underline underline-offset-4 hover:bg-brand-soft">{report.institution.nama_institusi}</Link>
                    {" · "}<T id={TYPE_LABEL[report.institution.jenis_institusi]} en={TYPE_LABEL_EN[report.institution.jenis_institusi]} />
                  </p>
                  <p className="text-sm text-text-muted"><LocalizedText text={report.zone.nama_zona} /> · <LocalizedText text={report.detail_lokasi} /></p>
                  <p className="mt-1 text-xs text-text-muted"><LocalizedDate date={report.created_at} /> · <strong className="text-text">{report._count.confirmations}</strong> <T id="konfirmasi" en="confirmations" /></p>
                  <p className="mt-3 text-sm">{report.deskripsi}</p>
                  {report.id_audit && <p className="mt-2 text-sm"><T id="Tertaut ke" en="Linked to" /> <Link className="-ml-1 inline-flex min-h-11 min-w-11 items-center rounded-control px-1 font-semibold text-brand-ink underline underline-offset-4 hover:bg-brand-soft" href={`/dashboard/auditor/audits/${report.id_audit}`}>Audit #{report.id_audit}</Link></p>}
                  {["menunggu", "ditinjau", "terjadwal"].includes(report.status_laporan) && <ReportReviewForm reportId={report.id_report} currentStatus={report.status_laporan} />}
                  {report.status_laporan === "ditolak" && report.alasan_tolak && <p className="mt-3 flex gap-2 rounded-control border-l-4 border-status-gagal-border bg-status-gagal-bg p-3 text-sm text-status-gagal"><Icon name="cancel" className="mt-0.5 size-4" /><span><span className="font-bold"><T id="Alasan:" en="Reason:" /></span> {report.alasan_tolak}</span></p>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

export default function AuditorDashboard({ searchParams }: PageProps<"/dashboard/auditor">) {
  return <Suspense fallback={<main className="mx-auto max-w-6xl px-4 py-8"><p role="status"><T id="Memuat workspace auditor..." en="Loading auditor workspace..." /></p></main>}><AuditorWorkspace searchParams={searchParams as SearchParams} /></Suspense>;
}
