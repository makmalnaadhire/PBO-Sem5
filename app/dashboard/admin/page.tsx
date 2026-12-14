import Link from "next/link";
import { Suspense } from "react";
import { CampusBuildingActions, CampusBuildingForm, AuditZonesForm, DeleteIndicatorButton, IndicatorForm, AuditorDecision, ReportModeration } from "@/components/admin-forms";
import { ReportStatusBadge } from "@/components/compliance";
import { Icon } from "@/components/icons";
import { EvidenceImage } from "@/components/evidence-image";
import { T } from "@/components/ui-preferences";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { TYPE_LABEL, TYPE_LABEL_EN } from "@/lib/labels";
import { LocalizedDate, LocalizedText } from "@/components/ui-preferences";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const TABS = ["buildings", "checklist", "auditors", "reports"] as const;
type Tab = (typeof TABS)[number];
const TAB_LABELS: Record<Tab, { id: string; en: string }> = {
  buildings: { id: "Gedung Kampus", en: "Campus Buildings" },
  checklist: { id: "Zona & Checklist", en: "Zones & Checklist" },
  auditors: { id: "Akun Auditor", en: "Auditor Accounts" },
  reports: { id: "Moderasi Laporan", en: "Report Moderation" },
};

function validCredentialUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

async function AdminConsole({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireRole(["super_admin"], "/dashboard/admin");
  const query = await searchParams;
  const rawTab = Array.isArray(query.tab) ? query.tab[0] : query.tab;
  const tab: Tab = TABS.includes(rawTab as Tab) ? (rawTab as Tab) : "buildings";

  const [buildingCount, pendingAuditorCount, openReportCount, zones] = await Promise.all([
    prisma.institution.count({ where: { status_aktif: true } }),
    prisma.user.count({ where: { role: "auditor", status_akun: "pending" } }),
    prisma.publicReport.count({ where: { status_laporan: { notIn: ["arsip", "selesai"] } } }),
    prisma.auditZone.findMany({ orderBy: [{ urutan_tahap: "asc" }, { id_zone: "asc" }], include: { indicators: { orderBy: { id_indicator: "asc" } } } }),
  ]);

  const buildings = tab === "buildings" ? await prisma.institution.findMany({ orderBy: [{ status_aktif: "desc" }, { nama_institusi: "asc" }] }) : [];
  const auditors = tab === "auditors" ? await prisma.user.findMany({ where: { role: "auditor" }, orderBy: { created_at: "desc" } }) : [];
  auditors.sort((a, b) => (a.status_akun === "pending" ? -1 : 0) - (b.status_akun === "pending" ? -1 : 0));
  const reports = tab === "reports" ? await prisma.publicReport.findMany({
    include: {
      institution: { select: { id_institution: true, nama_institusi: true } },
      zone: { select: { nama_zona: true } },
      _count: { select: { confirmations: true } },
    },
    orderBy: [{ status_laporan: "asc" }, { created_at: "desc" }],
  }) : [];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-brand-ink"><T id="Konsol Super Admin" en="Super Admin Console" /></p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl"><T id="Universitas Mulia Balikpapan" en="Universitas Mulia Balikpapan" /></h1>
          <p className="mt-1 text-text-muted"><T id="Kelola gedung kampus, standar checklist, auditor, dan laporan publik." en="Manage campus buildings, checklist standards, auditor accounts, and public reports." /></p>
        </div>
        <p className="text-sm text-text-muted"><T id="Masuk sebagai" en="Signed in as" /> <strong>{user.nama}</strong></p>
      </header>

      <section aria-labelledby="admin-summary-label" className="mt-6 grid gap-3 sm:grid-cols-3">
        <span id="admin-summary-label" className="sr-only"><T id="Ringkasan administrasi" en="Administration summary" /></span>
        <SummaryCard label="Gedung aktif" en="Active buildings" value={buildingCount} />
        <SummaryCard label="Auditor menunggu persetujuan" en="Auditors pending approval" value={pendingAuditorCount} />
        <SummaryCard label="Laporan terbuka" en="Open reports" value={openReportCount} />
      </section>

      <nav aria-labelledby="admin-sections-label" className="mt-7 flex flex-wrap gap-2 border-b border-border pb-3">
        <span id="admin-sections-label" className="sr-only"><T id="Bagian administrasi" en="Administration sections" /></span>
        {TABS.map((item) => (
          <Link key={item} href={`/dashboard/admin?tab=${item}`} aria-current={tab === item ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-control border px-4 text-sm ${tab === item ? "border-brand-ink border-b-4 bg-brand-soft font-bold text-text" : "border-border-strong font-semibold hover:bg-surface-muted"}`}>
            <T id={TAB_LABELS[item].id} en={TAB_LABELS[item].en} />
          </Link>
        ))}
      </nav>

      {tab === "buildings" && (
        <section aria-labelledby="buildings-title" className="mt-6">
          <h2 id="buildings-title" className="text-2xl font-bold"><T id="Master Gedung Kampus" en="Campus Building Directory" /></h2>
          <p className="mt-1 text-sm text-text-muted"><T id="Data gedung yang dinonaktifkan tetap tersimpan dan tidak tampil di direktori publik." en="Deactivated buildings remain stored and are hidden from the public directory." /></p>
          <h3 className="mt-5 text-lg font-bold"><T id="Tambah gedung" en="Add a building" /></h3>
          <CampusBuildingForm building={null} />
          <ul className="mt-5 space-y-4">
            {buildings.map((building) => (
              <li key={building.id_institution} className={`rounded-card border p-card shadow-card ${building.status_aktif ? "border-border bg-surface" : "border-dashed border-border-strong bg-surface-muted"}`}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div><h3 className="text-lg font-bold">{building.nama_institusi}</h3><p className="text-sm text-text-muted"><T id={TYPE_LABEL[building.jenis_institusi]} en={TYPE_LABEL_EN[building.jenis_institusi]} /> · <LocalizedText text={building.lokasi_wilayah} /></p></div>
                  <ActiveBadge active={building.status_aktif} />
                </div>
                <CampusBuildingForm building={{ id: building.id_institution, name: building.nama_institusi, type: building.jenis_institusi, location: building.lokasi_wilayah, address: building.alamat_lengkap }} />
                <div className="mt-3"><CampusBuildingActions id={building.id_institution} active={building.status_aktif} /></div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tab === "checklist" && (
        <section aria-labelledby="checklist-title" className="mt-6 space-y-7">
          <div><h2 id="checklist-title" className="text-2xl font-bold"><T id="Zona Audit & Bobot" en="Audit Zones & Weights" /></h2><p className="mt-1 text-sm text-text-muted"><T id="Bobot zona lintas seluruh gedung harus selalu berjumlah 100%. Urutan tahap menentukan kelompok pada checklist empat tahap." en="Zone weights across all buildings must total 100%. The stage number determines its group in the four-step checklist." /></p></div>
          <AuditZonesForm zones={zones.map((zone) => ({ id: zone.id_zone, name: zone.nama_zona, description: zone.deskripsi ?? "", weight: Number(zone.bobot_zona), stage: zone.urutan_tahap }))} />
          <div>
            <h3 className="text-xl font-bold"><T id="Indikator Checklist" en="Checklist Indicators" /></h3>
            <p className="mt-1 text-sm text-text-muted"><T id="Bobot indikator dinormalisasi oleh perhitungan skor per zona. Indikator yang sudah dipakai audit dapat dinonaktifkan, tetapi tidak dihapus." en="Indicator weights are normalized in each zone score. Indicators used in audits can be deactivated, but cannot be deleted." /></p>
            <div className="mt-3"><IndicatorForm zones={zones.map((zone) => ({ id: zone.id_zone, name: zone.nama_zona }))} /></div>
            <div className="mt-4 space-y-5">
              {zones.map((zone) => (
                <div key={zone.id_zone} className="rounded-card border border-border bg-surface p-card shadow-card">
                  <h4 className="mb-3 font-bold"><LocalizedText text={zone.nama_zona} /> · {zone.indicators.length} <T id="indikator" en="indicators" /></h4>
                  <ul className="space-y-3">
                    {zone.indicators.map((indicator) => (
                      <li key={indicator.id_indicator} className="grid gap-2 md:grid-cols-[1fr_auto]">
                        <IndicatorForm zones={zones.map((item) => ({ id: item.id_zone, name: item.nama_zona }))} indicator={{ id: indicator.id_indicator, zoneId: indicator.id_zone, name: indicator.nama_indikator, description: indicator.deskripsi ?? "", weight: Number(indicator.bobot_indikator), active: indicator.status_aktif }} />
                        <div className="flex items-center gap-2"><ActiveBadge active={indicator.status_aktif} /><DeleteIndicatorButton id={indicator.id_indicator} /></div>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {tab === "auditors" && (
        <section aria-labelledby="auditors-title" className="mt-6">
          <h2 id="auditors-title" className="text-2xl font-bold"><T id="Persetujuan Akun Auditor" en="Auditor Account Approval" /></h2>
          <p className="mt-1 text-sm text-text-muted"><T id="Pendaftar berstatus pending belum dapat masuk ke workspace audit." en="Pending applicants cannot access the auditor workspace." /></p>
          {auditors.length ? <ul className="mt-4 space-y-3">{auditors.map((auditor) => {
            const credentialUrl = validCredentialUrl(auditor.kredensial_url);
            return <li key={auditor.id_user} className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-border bg-surface p-card shadow-card">
              <div><div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-bold">{auditor.nama}</h3><AccountStatusBadge status={auditor.status_akun} /></div><p className="mt-1 text-sm text-text-muted">{auditor.email}</p>{credentialUrl ? <a href={credentialUrl} target="_blank" rel="noreferrer" className="-ml-1 inline-flex min-h-11 min-w-11 items-center rounded-control px-1 font-semibold text-brand-ink underline underline-offset-4 hover:bg-brand-soft text-sm"><T id="Lihat kredensial" en="View credentials" /></a> : <p className="mt-1 text-sm text-text-muted"><T id="Kredensial tidak tersedia" en="Credentials unavailable" /></p>}</div>
              {auditor.status_akun === "pending" && <div className="flex gap-2"><AuditorDecision id={auditor.id_user} status="active" /><AuditorDecision id={auditor.id_user} status="rejected" /></div>}
            </li>;
          })}</ul> : <p className="mt-4 rounded-card border border-dashed border-border-strong bg-surface p-6 text-center text-text-muted"><T id="Belum ada akun auditor." en="No auditor accounts yet." /></p>}
        </section>
      )}

      {tab === "reports" && (
        <section aria-labelledby="reports-title" className="mt-6">
          <h2 id="reports-title" className="text-2xl font-bold"><T id="Moderasi Laporan Publik" en="Public Report Moderation" /></h2>
          <p className="mt-1 text-sm text-text-muted"><T id="Arsipkan laporan spam atau pulihkan laporan yang diarsipkan. Pemulihan mengembalikan status ke Menunggu Tinjauan." en="Archive spam reports or restore archived reports. Restored reports return to Pending Review." /></p>
          {reports.length ? <ul className="mt-4 space-y-3">{reports.map((report) => <li key={report.id_report} className="grid gap-5 rounded-card border border-border bg-surface p-card shadow-card md:grid-cols-[10rem_1fr_auto]">
            <EvidenceImage src={report.foto_bukti_url} alt={{ id: `Foto bukti: ${report.judul_kendala}`, en: `Evidence photo: ${report.judul_kendala}` }} width={320} height={220} className="h-36 w-full rounded-control border border-border object-cover" />
            <div><div className="flex flex-wrap items-start justify-between gap-2"><h3 className="text-lg leading-snug font-bold">{report.judul_kendala}</h3><ReportStatusBadge status={report.status_laporan} /></div><p className="text-sm text-text-muted"><Link href={`/institutions/${report.institution.id_institution}`} className="-ml-1 inline-flex min-h-11 min-w-11 items-center rounded-control px-1 font-semibold text-brand-ink underline underline-offset-4 hover:bg-brand-soft">{report.institution.nama_institusi}</Link> · <LocalizedText text={report.zone.nama_zona} /></p><p className="mt-1 text-xs text-text-muted"><LocalizedDate date={report.created_at} /> · {report._count.confirmations} <T id="konfirmasi" en="confirmations" /> · <LocalizedText text={report.detail_lokasi} /></p><p className="mt-2 text-sm">{report.deskripsi}</p>{report.alasan_tolak && <p className="mt-3 flex gap-2 rounded-control border-l-4 border-status-gagal-border bg-status-gagal-bg p-3 text-sm text-status-gagal"><Icon name="cancel" className="mt-0.5 size-4" /><span>{report.alasan_tolak}</span></p>}</div>
            <div className="self-center"><ReportModeration id={report.id_report} archived={report.status_laporan === "arsip"} /></div>
          </li>)}</ul> : <p className="mt-4 rounded-card border border-dashed border-border-strong bg-surface p-6 text-center text-text-muted"><T id="Belum ada laporan publik." en="No public reports yet." /></p>}
        </section>
      )}
    </main>
  );
}

// Badge status dengan ikon + teks, sehingga tidak bergantung pada warna saja.
const pill = "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-pill border px-2.5 py-1 text-xs font-bold";

function ActiveBadge({ active }: { active: boolean }) {
  return active
    ? <span className={`${pill} border-status-memenuhi-border bg-status-memenuhi-bg text-status-memenuhi`}><Icon name="checkCircle" /><T id="Aktif" en="Active" /></span>
    : <span className={`${pill} border-border-strong bg-surface-muted text-text-muted`}><Icon name="notApplicable" /><T id="Nonaktif" en="Inactive" /></span>;
}

function AccountStatusBadge({ status }: { status: string }) {
  if (status === "pending") return <span className={`${pill} border-status-belum-border bg-status-belum-bg text-status-belum`}><Icon name="schedule" /><T id="Menunggu" en="Pending" /></span>;
  if (status === "active") return <span className={`${pill} border-status-memenuhi-border bg-status-memenuhi-bg text-status-memenuhi`}><Icon name="checkCircle" /><T id="Aktif" en="Active" /></span>;
  if (status === "rejected") return <span className={`${pill} border-status-gagal-border bg-status-gagal-bg text-status-gagal`}><Icon name="cancel" /><T id="Ditolak" en="Rejected" /></span>;
  return <span className={`${pill} border-border-strong bg-surface-muted text-text-muted`}><Icon name="notApplicable" /><T id="Nonaktif" en="Inactive" /></span>;
}

function SummaryCard({ label, en, value }: { label: string; en: string; value: number }) {
  return <article className="rounded-card border border-border bg-surface p-card shadow-card"><p className="text-sm font-semibold text-text-muted"><T id={label} en={en} /></p><p className="mt-1 text-3xl font-extrabold">{value}</p></article>;
}

export default function AdminDashboard({ searchParams }: PageProps<"/dashboard/admin">) {
  return <Suspense fallback={<main className="mx-auto max-w-6xl px-4 py-8"><p role="status"><T id="Memuat dashboard admin..." en="Loading admin dashboard..." /></p></main>}><AdminConsole searchParams={searchParams as SearchParams} /></Suspense>;
}
