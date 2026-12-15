import Link from "next/link";
import { Suspense } from "react";
import { StatusBadge } from "@/components/compliance";
import { ExportLinks } from "@/components/export-links";
import { Icon } from "@/components/icons";
import { EvidenceImage } from "@/components/evidence-image";
import { ReportReviewForm } from "@/components/report-review-form";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { formatScore, REPORT_STATUS_LABEL, REPORT_STATUS_LABEL_EN } from "@/lib/labels";
import { LocalizedDate, LocalizedText, T, TOption } from "@/components/ui-preferences";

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

  const [summary, audits, reports, pendingCount] = await Promise.all([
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
        user: { select: { nama: true } },
        _count: { select: { confirmations: true } },
      },
      orderBy: [{ confirmations: { _count: "desc" } }, { created_at: "asc" }],
      take: 40,
    }),
    prisma.publicReport.count({ where: { status_laporan: "menunggu" } }),
  ]);
  const draftCount = summary.find((item) => item.status_audit === "draft")?._count._all ?? 0;
  const publishedCount = summary.find((item) => item.status_audit === "published")?._count._all ?? 0;
  const metrics = [
    { icon: "editDocument" as const, value: draftCount, id: "Audit Draft", en: "Draft Audits" },
    { icon: "verified" as const, value: publishedCount, id: "Audit Terbit", en: "Published Audits" },
    { icon: "schedule" as const, value: pendingCount, id: "Laporan Menunggu Tinjauan", en: "Reports Pending Review" },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-base font-semibold text-brand-ink"><T id="Workspace Auditor" en="Auditor Workspace" /></p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight sm:text-4xl"><T id="Selamat datang," en="Welcome," /> {user.nama}</h1>
          <p className="mt-1 text-base text-text-muted"><T id="Kelola laporan publik dan audit aksesibilitas fisik." en="Manage public reports and physical accessibility audits." /></p>
        </div>
        <Link href="/dashboard/auditor/audits/new" className="inline-flex min-h-11 items-center gap-1.5 rounded-control bg-brand px-5 text-base font-semibold text-on-brand hover:bg-brand-hover">
          <Icon name="add" className="size-5" />
          <T id="Buat Audit Baru" en="Create New Audit" />
        </Link>
      </div>

      <section aria-labelledby="ringkasan-auditor" className="mt-6">
        <h2 id="ringkasan-auditor" className="sr-only"><T id="Ringkasan" en="Summary" /></h2>
        <dl className="grid gap-4 sm:grid-cols-3">
          {metrics.map((metric) => (
            <div key={metric.id} className="flex items-center gap-4 rounded-card border border-border border-l-4 border-l-brand-ink bg-surface p-card shadow-card">
              <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-control bg-brand-soft text-brand-ink"><Icon name={metric.icon} className="size-6" /></span>
              <div className="flex flex-col-reverse">
                <dt className="text-base font-semibold text-text-muted"><T id={metric.id} en={metric.en} /></dt>
                <dd className="text-4xl font-extrabold tabular-nums">{metric.value}</dd>
              </div>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="antrean-laporan" className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="antrean-laporan" className="text-2xl font-bold"><T id="Antrean Laporan Publik" en="Public Report Queue" /></h2>
            <p className="mt-1 text-base text-text-muted"><T id="Diurutkan dari konfirmasi (upvote) terbanyak." en="Sorted by most confirmations (upvotes)." /></p>
          </div>
          <form method="get" action="/dashboard/auditor" className="flex flex-wrap items-end gap-2">
            <div>
              <label htmlFor="report-status" className="block text-base font-semibold"><T id="Filter status" en="Filter status" /></label>
              <select id="report-status" name="status" defaultValue={validStatus} className="mt-1 min-h-11 rounded-control border border-outline bg-surface px-3 text-base">
                <option value=""><TOption id="Semua kecuali arsip" en="All except archived" /></option>
                {REPORT_STATUSES.map((status) => <option key={status} value={status}><TOption id={REPORT_STATUS_LABEL[status]} en={REPORT_STATUS_LABEL_EN[status]} /></option>)}
              </select>
            </div>
            <button type="submit" className="inline-flex min-h-11 items-center gap-1.5 rounded-control border border-outline bg-surface px-4 text-base font-semibold hover:bg-brand-soft"><Icon name="tune" className="size-5" /><T id="Terapkan" en="Apply" /></button>
          </form>
        </div>
        {reports.length === 0 ? (
          <p className="mt-4 rounded-card border border-dashed border-outline bg-surface p-6 text-center text-base text-text-muted"><T id="Tidak ada laporan pada status ini." en="No reports with this status." /></p>
        ) : (
          <ol className="mt-4 space-y-3">
            {reports.map((report) => {
              const reviewable = ["menunggu", "ditinjau", "terjadwal"].includes(report.status_laporan);
              return (
                <li key={report.id_report} className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
                  <article aria-labelledby={`laporan-${report.id_report}`} className="grid grid-cols-[4.5rem_minmax(0,1fr)] sm:grid-cols-[5.5rem_minmax(0,1fr)]">
                    <div className="flex flex-col items-center justify-start gap-0.5 border-r border-border bg-surface-muted px-2 py-4 text-center">
                      <Icon name="thumbUp" className="size-5 text-brand-ink" />
                      <span className="text-2xl font-extrabold tabular-nums">{report._count.confirmations}</span>
                      <span className="text-base text-text-muted"><T id="upvote" en="upvotes" /></span>
                    </div>
                    <div className="min-w-0 p-card">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                        <Link href={`/institutions/${report.institution.id_institution}`} className="inline-flex min-h-11 items-center rounded-control bg-brand-strong px-3 font-display text-lg font-extrabold tracking-wide text-on-brand underline-offset-4 hover:underline">
                          {report.institution.nama_institusi}
                        </Link>
                        <StatusBadge kind="laporan" status={report.status_laporan} />
                        <span className="text-base text-text-muted tabular-nums"><LocalizedDate date={report.created_at} /></span>
                      </div>
                      <h3 id={`laporan-${report.id_report}`} className="mt-2 text-xl leading-snug font-bold">{report.judul_kendala}</h3>
                      <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-base text-text-muted">
                        <Icon name="person" className="size-5" />
                        <span><T id="Pelapor:" en="Reporter:" /> <span className="font-semibold text-text">{report.user.nama}</span></span>
                        <span aria-hidden="true">·</span>
                        <span><LocalizedText text={report.zone.nama_zona} /> · <LocalizedText text={report.detail_lokasi} /></span>
                      </p>
                      <details className="group mt-3 rounded-control border border-border">
                        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 text-base font-semibold text-brand-ink hover:bg-brand-soft [&::-webkit-details-marker]:hidden">
                          <Icon name="expandMore" className="size-5 transition-transform group-open:rotate-180" />
                          <T id="Deskripsi & foto bukti" en="Description & evidence photo" />
                        </summary>
                        <div className="grid gap-4 border-t border-border p-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
                          <p className="text-base">{report.deskripsi}</p>
                          <EvidenceImage src={report.foto_bukti_url} alt={{ id: `Foto bukti: ${report.judul_kendala}`, en: `Evidence photo: ${report.judul_kendala}` }} width={448} height={300} className="aspect-[3/2] w-full rounded-control border border-border object-cover" />
                        </div>
                      </details>
                      {report.id_audit && <p className="mt-2 text-base"><T id="Tertaut ke" en="Linked to" /> <Link className="inline-flex min-h-11 items-center rounded-control px-1 font-semibold text-brand-ink underline underline-offset-4 hover:bg-brand-soft" href={`/dashboard/auditor/audits/${report.id_audit}`}>Audit #{report.id_audit}</Link></p>}
                      {report.status_laporan === "ditolak" && report.alasan_tolak && <p className="mt-3 flex gap-2 rounded-control border-l-4 border-status-gagal-border bg-status-gagal-bg p-3 text-base text-status-gagal"><Icon name="cancel" className="mt-0.5 size-5" /><span><span className="font-bold"><T id="Alasan:" en="Reason:" /></span> {report.alasan_tolak}</span></p>}
                      {reviewable && <div className="mt-3"><ReportReviewForm reportId={report.id_report} currentStatus={report.status_laporan} /></div>}
                    </div>
                  </article>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section aria-labelledby="audit-terakhir" className="mt-10">
        <h2 id="audit-terakhir" className="text-2xl font-bold"><T id="Audit Saya" en="My Audits" /></h2>
        <p className="mt-1 text-base text-text-muted"><T id="Draft dapat dilanjutkan, audit terbit dapat diekspor." en="Drafts can be resumed; published audits can be exported." /></p>
        {audits.length === 0 ? (
          <p className="mt-4 rounded-card border border-dashed border-outline bg-surface p-6 text-center text-base text-text-muted"><T id="Belum ada sesi audit." en="No audit sessions yet." /></p>
        ) : (
          <ul className="mt-4 grid gap-4 md:grid-cols-2">
            {audits.map((audit) => (
              <li key={audit.id_audit} className="flex flex-col rounded-card border border-border bg-surface p-card shadow-card">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-display text-xl font-extrabold">{audit.institution.nama_institusi}</h3>
                    <p className="mt-1 text-base text-text-muted"><LocalizedText text={audit.area_cakupan} /> · <span className="tabular-nums">{audit.periode_audit}</span></p>
                  </div>
                  <StatusBadge kind="audit" status={audit.status_audit === "published" ? "published" : "draft"} />
                </div>
                <p className="mt-3 mb-4 text-base"><T id="Skor" en="Score" /> <strong className="tabular-nums">{formatScore(Number(audit.skor_total))}</strong>/100{audit.published_at && <> · <LocalizedDate date={audit.published_at} /></>}</p>
                <div className="mt-auto flex flex-wrap gap-2 border-t border-border pt-4">
                  <Link href={`/dashboard/auditor/audits/${audit.id_audit}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-control border border-brand-ink px-4 text-base font-semibold text-brand-ink hover:bg-brand-soft"><Icon name={audit.status_audit === "draft" ? "edit" : "visibility"} className="size-5" />{audit.status_audit === "draft" ? <T id="Lanjutkan Draft" en="Resume Draft" /> : <T id="Lihat Audit" en="View Audit" />}<span className="sr-only"> {audit.institution.nama_institusi}</span></Link>
                  {audit.status_audit === "published" && <ExportLinks auditId={audit.id_audit} name={audit.institution.nama_institusi} csvOnly />}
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
