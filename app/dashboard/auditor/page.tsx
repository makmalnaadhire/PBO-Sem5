import Link from "next/link";
import { Suspense } from "react";
import { EvidenceImage } from "@/components/evidence-image";
import { ReportReviewForm } from "@/components/report-review-form";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { formatScore, REPORT_STATUS_LABEL, REPORT_STATUS_LABEL_EN, TYPE_LABEL, TYPE_LABEL_EN } from "@/lib/labels";
import { LocalizedDate, LocalizedText, T } from "@/components/ui-preferences";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const REPORT_STATUSES = ["menunggu", "ditinjau", "terjadwal", "selesai", "ditolak", "arsip"] as const;
const STATUS_STYLES: Record<string, string> = {
  menunggu: "border-gray-500 bg-gray-100 text-gray-900",
  ditinjau: "border-blue-800 bg-blue-50 text-blue-900",
  terjadwal: "border-indigo-800 bg-indigo-50 text-indigo-900",
  selesai: "border-green-800 bg-green-100 text-green-900",
  ditolak: "border-red-800 bg-red-100 text-red-900",
  arsip: "border-gray-600 bg-gray-200 text-gray-900",
};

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
          <p className="text-sm text-gray-600"><T id="Workspace Auditor" en="Auditor Workspace" /></p>
          <h1 className="text-3xl font-extrabold"><T id="Selamat datang," en="Welcome," /> {user.nama}</h1>
          <p className="mt-1 text-gray-700"><T id="Kelola laporan publik dan audit aksesibilitas fisik." en="Manage public reports and physical accessibility audits." /></p>
        </div>
        <Link href="/dashboard/auditor/audits/new" className="rounded bg-blue-800 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900"><T id="Buat Audit Baru" en="Create New Audit" /></Link>
      </div>

      <section aria-labelledby="audit-summary-label" className="mt-6 grid gap-4 sm:grid-cols-2">
        <span id="audit-summary-label" className="sr-only"><T id="Ringkasan audit" en="Audit summary" /></span>
        <article className="rounded-lg border border-gray-300 bg-white p-4 shadow-sm">
          <p className="text-sm font-semibold text-gray-700"><T id="Audit Draft" en="Draft Audits" /></p>
          <p className="mt-1 text-3xl font-extrabold">{draftCount}</p>
        </article>
        <article className="rounded-lg border border-gray-300 bg-white p-4 shadow-sm">
          <p className="text-sm font-semibold text-gray-700"><T id="Audit Published" en="Published Audits" /></p>
          <p className="mt-1 text-3xl font-extrabold">{publishedCount}</p>
        </article>
      </section>

      <section aria-labelledby="audit-terakhir" className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="audit-terakhir" className="text-xl font-bold"><T id="Audit Saya" en="My Audits" /></h2>
            <p className="text-sm text-gray-700"><T id="Draft dapat dilanjutkan, audit terbit dapat diekspor." en="Drafts can be resumed; published audits can be exported." /></p>
          </div>
        </div>
        {audits.length === 0 ? (
          <p className="mt-3 rounded border border-dashed border-gray-400 p-5 text-gray-700"><T id="Belum ada sesi audit." en="No audit sessions yet." /></p>
        ) : (
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {audits.map((audit) => (
              <li key={audit.id_audit} className="rounded-lg border border-gray-300 bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold">{audit.institution.nama_institusi}</h3>
                    <p className="mt-1 text-sm text-gray-700"><LocalizedText text={audit.area_cakupan} /> · {audit.periode_audit}</p>
                  </div>
                  <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${audit.status_audit === "published" ? STATUS_STYLES.selesai : STATUS_STYLES.menunggu}`}>
                    {audit.status_audit === "published" ? <T id="Terbit" en="Published" /> : <T id="Draft" en="Draft" />}
                  </span>
                </div>
                <p className="mt-2 text-sm"><T id="Skor" en="Score" /> {formatScore(Number(audit.skor_total))}/100{audit.published_at && <> · <LocalizedDate date={audit.published_at} /></>}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link href={`/dashboard/auditor/audits/${audit.id_audit}`} className="rounded border border-blue-800 px-3 py-1.5 text-sm font-semibold text-blue-800 hover:bg-blue-50">{audit.status_audit === "draft" ? <T id="Lanjutkan Draft" en="Resume Draft" /> : <T id="Lihat Audit" en="View Audit" />}</Link>
                  {audit.status_audit === "published" && <Link href={`/dashboard/auditor/audits/${audit.id_audit}/export/csv`} className="rounded border border-gray-600 px-3 py-1.5 text-sm font-semibold hover:bg-gray-100"><T id="Unduh CSV" en="Download CSV" /></Link>}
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
            <p className="text-sm text-gray-700"><T id="Prioritas berdasarkan jumlah konfirmasi terbanyak." en="Prioritized by most confirmations." /></p>
          </div>
          <form method="get" action="/dashboard/auditor" className="flex items-center gap-2">
            <label htmlFor="report-status" className="text-sm font-semibold"><T id="Filter status" en="Filter status" /></label>
            <select id="report-status" name="status" defaultValue={validStatus} className="rounded border border-gray-500 bg-white px-3 py-2 text-sm">
              <option value=""><T id="Semua kecuali arsip" en="All except archived" /></option>
              {REPORT_STATUSES.map((status) => <option key={status} value={status}><T id={REPORT_STATUS_LABEL[status]} en={REPORT_STATUS_LABEL_EN[status]} /></option>)}
            </select>
            <button type="submit" className="rounded border border-gray-700 px-3 py-2 text-sm font-semibold hover:bg-gray-100"><T id="Filter" en="Apply" /></button>
          </form>
        </div>
        {reports.length === 0 ? (
          <p className="mt-3 rounded border border-dashed border-gray-400 p-6 text-center text-gray-700"><T id="Tidak ada laporan pada status ini." en="No reports with this status." /></p>
        ) : (
          <ul className="mt-4 space-y-4">
            {reports.map((report) => (
              <li key={report.id_report} className="grid gap-4 rounded-lg border border-gray-300 bg-white p-4 shadow-sm md:grid-cols-[15rem_1fr]">
                <div className="overflow-hidden rounded bg-gray-100">
                  <EvidenceImage src={report.foto_bukti_url} alt={{ id: `Foto bukti: ${report.judul_kendala}`, en: `Evidence photo: ${report.judul_kendala}` }} width={480} height={320} className="h-48 w-full object-cover" />
                </div>
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="text-lg font-bold">{report.judul_kendala}</h3>
                    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${STATUS_STYLES[report.status_laporan]}`}>
                      <T id={REPORT_STATUS_LABEL[report.status_laporan]} en={REPORT_STATUS_LABEL_EN[report.status_laporan]} />
                    </span>
                  </div>
                  <p className="mt-1 text-sm">
                    <Link href={`/institutions/${report.institution.id_institution}`} className="font-semibold text-blue-800 underline">{report.institution.nama_institusi}</Link>
                    {" · "}<T id={TYPE_LABEL[report.institution.jenis_institusi]} en={TYPE_LABEL_EN[report.institution.jenis_institusi]} />
                  </p>
                  <p className="mt-1 text-sm text-gray-700"><LocalizedText text={report.zone.nama_zona} /> · <LocalizedText text={report.detail_lokasi} /></p>
                  <p className="mt-1 text-xs text-gray-600"><LocalizedDate date={report.created_at} /> · {report._count.confirmations} <T id="konfirmasi" en="confirmations" /></p>
                  <p className="mt-3 text-sm">{report.deskripsi}</p>
                  {report.id_audit && <p className="mt-2 text-sm"><T id="Tertaut ke" en="Linked to" /> <Link className="font-semibold text-blue-800 underline" href={`/dashboard/auditor/audits/${report.id_audit}`}>Audit #{report.id_audit}</Link></p>}
                  {["menunggu", "ditinjau", "terjadwal"].includes(report.status_laporan) && <ReportReviewForm reportId={report.id_report} currentStatus={report.status_laporan} />}
                  {report.status_laporan === "ditolak" && report.alasan_tolak && <p className="mt-2 rounded bg-red-50 p-2 text-sm text-red-900"><T id="Alasan:" en="Reason:" /> {report.alasan_tolak}</p>}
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
