import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { CampusBuildingActions, CampusBuildingForm, AuditZonesForm, DeleteIndicatorButton, IndicatorForm, AuditorDecision, ReportModeration, WeightTotal } from "@/components/admin-forms";
import { StatusBadge } from "@/components/compliance";
import { Icon, type IconName } from "@/components/icons";
import { EvidenceImage } from "@/components/evidence-image";
import { T } from "@/components/ui-preferences";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { formatScore, TYPE_LABEL, TYPE_LABEL_EN } from "@/lib/labels";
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
const TAB_ICONS: Record<Tab, IconName> = { buildings: "apartment", checklist: "tune", auditors: "verified", reports: "report" };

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

  const buildings = tab === "buildings" ? await prisma.institution.findMany({
    orderBy: [{ status_aktif: "desc" }, { nama_institusi: "asc" }],
    include: { _count: { select: { audits: { where: { status_audit: "published" } } } } },
  }) : [];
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
  const zoneTotal = zones.reduce((sum, zone) => sum + Number(zone.bobot_zona), 0);
  const counts: Partial<Record<Tab, number>> = { auditors: pendingAuditorCount, reports: openReportCount };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-base font-semibold text-brand-ink"><T id="Konsol Super Admin" en="Super Admin Console" /></p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight sm:text-4xl"><T id="Administrasi Sistem" en="System Administration" /></h1>
          <p className="mt-1 text-base text-text-muted"><T id="Kelola gedung kampus, standar checklist, auditor, dan laporan publik." en="Manage campus buildings, checklist standards, auditor accounts, and public reports." /></p>
        </div>
        <p className="flex items-center gap-1.5 text-base text-text-muted"><Icon name="person" className="size-5" /><T id="Masuk sebagai" en="Signed in as" /> <strong className="text-text">{user.nama}</strong></p>
      </header>

      <section aria-labelledby="admin-summary-label" className="mt-6">
        <h2 id="admin-summary-label" className="sr-only"><T id="Ringkasan administrasi" en="Administration summary" /></h2>
        <dl className="grid gap-4 sm:grid-cols-3">
          <SummaryCard icon="apartment" label="Gedung aktif" en="Active buildings" value={buildingCount} />
          <SummaryCard icon="verified" label="Auditor menunggu persetujuan" en="Auditors pending approval" value={pendingAuditorCount} />
          <SummaryCard icon="report" label="Laporan terbuka" en="Open reports" value={openReportCount} />
        </dl>
      </section>

      {/* Navigasi antarbagian: tautan halaman biasa (?tab=), bukan tablist. */}
      <nav aria-labelledby="admin-sections-label" className="mt-8 -mx-4 overflow-x-auto px-4">
        <h2 id="admin-sections-label" className="sr-only"><T id="Bagian administrasi" en="Administration sections" /></h2>
        <ul className="flex min-w-max gap-2 border-b-2 border-border">
          {TABS.map((item) => (
            <li key={item}>
              <Link href={`/dashboard/admin?tab=${item}`} aria-current={tab === item ? "page" : undefined} className={`-mb-0.5 inline-flex min-h-11 items-center gap-2 rounded-t-control border-b-4 px-4 text-base ${tab === item ? "border-brand-ink bg-brand-soft font-bold text-text" : "border-transparent font-semibold text-text-muted hover:bg-surface-muted hover:text-text"}`}>
                <Icon name={TAB_ICONS[item]} className="size-5" />
                <T id={TAB_LABELS[item].id} en={TAB_LABELS[item].en} />
                {counts[item] ? <span className="rounded-pill bg-brand-strong px-2 text-base font-bold text-on-brand tabular-nums">{counts[item]}<span className="sr-only"> <T id="perlu tindakan" en="need action" /></span></span> : null}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {tab === "buildings" && (
        <section aria-labelledby="buildings-title" className="mt-6 space-y-6">
          <div>
            <h2 id="buildings-title" className="text-2xl font-bold"><T id="Master Gedung Kampus" en="Campus Building Directory" /></h2>
            <p className="mt-1 text-base text-text-muted"><T id="Data gedung yang dinonaktifkan tetap tersimpan dan tidak tampil di direktori publik." en="Deactivated buildings remain stored and are hidden from the public directory." /></p>
          </div>
          <TableWrap labelId="buildings-table-caption" caption={<T id="Daftar gedung kampus" en="Campus building list" />}>
            <thead><tr>
              <Th><T id="Kode / Nama" en="Code / Name" /></Th><Th><T id="Kategori" en="Category" /></Th><Th><T id="Lantai / area" en="Floor / area" /></Th><Th><T id="Kepatuhan" en="Compliance" /></Th><Th><T id="Status" en="Status" /></Th><Th><T id="Aksi" en="Actions" /></Th>
            </tr></thead>
            <tbody>
              {buildings.map((building) => {
                const audited = building._count.audits > 0;
                return (
                  <tr key={building.id_institution} className="border-t border-border align-top">
                    <Td><span className="inline-flex rounded-control bg-brand-strong px-2.5 py-1 font-display text-lg font-extrabold text-on-brand">{building.nama_institusi}</span></Td>
                    <Td><T id={TYPE_LABEL[building.jenis_institusi]} en={TYPE_LABEL_EN[building.jenis_institusi]} /></Td>
                    <Td><LocalizedText text={building.lokasi_wilayah} /></Td>
                    <Td><span className="flex flex-wrap items-center gap-2"><StatusBadge kind="gedung" status={audited ? building.status_kepatuhan : "belum"} />{audited && <span className="tabular-nums">{formatScore(Number(building.skor_terakhir))}</span>}</span></Td>
                    <Td><ActiveBadge active={building.status_aktif} /></Td>
                    <Td>
                      <div className="flex flex-wrap items-start gap-2">
                        <a href={`#ubah-gedung-${building.id_institution}`} className="inline-flex min-h-11 min-w-11 items-center gap-1.5 rounded-control border border-brand-ink bg-surface px-4 text-base font-semibold text-brand-ink hover:bg-brand-soft"><Icon name="edit" className="size-5" /><T id="Ubah" en="Edit" /><span className="sr-only"> {building.nama_institusi}</span></a>
                        <CampusBuildingActions id={building.id_institution} active={building.status_aktif} />
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </TableWrap>

          <section aria-labelledby="tambah-gedung">
            <h3 id="tambah-gedung" className="flex items-center gap-2 text-xl font-bold"><Icon name="add" className="size-6" /><T id="Tambah gedung" en="Add a building" /></h3>
            <div className="mt-3"><CampusBuildingForm building={null} /></div>
          </section>

          <section aria-labelledby="ubah-gedung" className="space-y-4">
            <h3 id="ubah-gedung" className="text-xl font-bold"><T id="Ubah data gedung" en="Edit building data" /></h3>
            {buildings.map((building) => (
              <div key={building.id_institution} id={`ubah-gedung-${building.id_institution}`} className="scroll-mt-4">
                <h4 className="mb-2 flex flex-wrap items-center gap-2 text-lg font-bold">{building.nama_institusi} <ActiveBadge active={building.status_aktif} /></h4>
                <CampusBuildingForm building={{ id: building.id_institution, name: building.nama_institusi, type: building.jenis_institusi, location: building.lokasi_wilayah, address: building.alamat_lengkap }} />
              </div>
            ))}
          </section>
        </section>
      )}

      {tab === "checklist" && (
        <section aria-labelledby="checklist-title" className="mt-6 space-y-8">
          <div>
            <h2 id="checklist-title" className="text-2xl font-bold"><T id="Zona Audit & Bobot" en="Audit Zones & Weights" /></h2>
            <p className="mt-1 text-base text-text-muted"><T id="Bobot zona lintas seluruh gedung harus selalu berjumlah 100%. Urutan tahap menentukan kelompok pada checklist empat tahap." en="Zone weights across all buildings must total 100%. The stage number determines its group in the four-step checklist." /></p>
          </div>
          <TableWrap labelId="zones-table-caption" caption={<T id="Ringkasan bobot zona tersimpan" en="Saved zone weight summary" />}>
            <thead><tr><Th><T id="Tahap" en="Stage" /></Th><Th><T id="Zona" en="Zone" /></Th><Th><T id="Indikator aktif" en="Active indicators" /></Th><Th><T id="Bobot zona" en="Zone weight" /></Th></tr></thead>
            <tbody>
              {zones.map((zone) => (
                <tr key={zone.id_zone} className="border-t border-border">
                  <Td><span className="tabular-nums">{zone.urutan_tahap}</span></Td>
                  <Td><LocalizedText text={zone.nama_zona} /></Td>
                  <Td><span className="tabular-nums">{zone.indicators.filter((indicator) => indicator.status_aktif).length}</span></Td>
                  <Td><span className="font-semibold tabular-nums">{formatScore(Number(zone.bobot_zona))}%</span></Td>
                </tr>
              ))}
            </tbody>
            <tfoot><tr className="border-t-2 border-outline"><th scope="row" colSpan={3} className="px-4 py-3 text-left text-base font-bold"><T id="Total tersimpan" en="Saved total" /></th><Td><WeightTotal total={zoneTotal} label={{ id: "Total", en: "Total" }} /></Td></tr></tfoot>
          </TableWrap>

          <section aria-labelledby="ubah-zona">
            <h3 id="ubah-zona" className="text-xl font-bold"><T id="Ubah zona & bobot" en="Edit zones & weights" /></h3>
            <div className="mt-3"><AuditZonesForm zones={zones.map((zone) => ({ id: zone.id_zone, name: zone.nama_zona, description: zone.deskripsi ?? "", weight: Number(zone.bobot_zona), stage: zone.urutan_tahap }))} /></div>
          </section>

          <section aria-labelledby="indikator-title">
            <h3 id="indikator-title" className="text-xl font-bold"><T id="Indikator Checklist" en="Checklist Indicators" /></h3>
            <p className="mt-1 text-base text-text-muted"><T id="Bobot indikator dinormalisasi oleh perhitungan skor per zona. Indikator yang sudah dipakai audit dapat dinonaktifkan, tetapi tidak dihapus." en="Indicator weights are normalized in each zone score. Indicators used in audits can be deactivated, but cannot be deleted." /></p>
            <h4 className="mt-4 text-lg font-bold"><T id="Tambah indikator" en="Add indicator" /></h4>
            <div className="mt-2"><IndicatorForm zones={zones.map((zone) => ({ id: zone.id_zone, name: zone.nama_zona }))} /></div>
            <div className="mt-5 space-y-5">
              {zones.map((zone) => {
                const activeTotal = zone.indicators.filter((indicator) => indicator.status_aktif).reduce((sum, indicator) => sum + Number(indicator.bobot_indikator), 0);
                return (
                  <section key={zone.id_zone} aria-labelledby={`zona-indikator-${zone.id_zone}`} className="rounded-card border border-border bg-surface p-card shadow-card">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                      <h4 id={`zona-indikator-${zone.id_zone}`} className="text-lg font-bold"><LocalizedText text={zone.nama_zona} /> · <span className="tabular-nums">{zone.indicators.length}</span> <T id="indikator" en="indicators" /></h4>
                      <WeightTotal total={activeTotal} label={{ id: "Total bobot indikator aktif", en: "Active indicator weight total" }} variant="indikator" note={{ id: "(tidak wajib 100%; bobot dinormalisasi saat skor zona dihitung)", en: "(need not total 100%; weights are normalized when the zone score is calculated)" }} />
                    </div>
                    <ul className="space-y-3">
                      {zone.indicators.map((indicator) => (
                        <li key={indicator.id_indicator} className="space-y-2">
                          <IndicatorForm zones={zones.map((item) => ({ id: item.id_zone, name: item.nama_zona }))} indicator={{ id: indicator.id_indicator, zoneId: indicator.id_zone, name: indicator.nama_indikator, description: indicator.deskripsi ?? "", weight: Number(indicator.bobot_indikator), active: indicator.status_aktif }} />
                          <div className="flex flex-wrap items-center gap-2"><ActiveBadge active={indicator.status_aktif} /><DeleteIndicatorButton id={indicator.id_indicator} /></div>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          </section>
        </section>
      )}

      {tab === "auditors" && (
        <section aria-labelledby="auditors-title" className="mt-6">
          <h2 id="auditors-title" className="text-2xl font-bold"><T id="Persetujuan Akun Auditor" en="Auditor Account Approval" /></h2>
          <p className="mt-1 text-base text-text-muted"><T id="Pendaftar berstatus pending belum dapat masuk ke workspace audit." en="Pending applicants cannot access the auditor workspace." /></p>
          {auditors.length ? (
            <div className="mt-4">
              <TableWrap labelId="auditors-table-caption" caption={<T id="Daftar akun auditor" en="Auditor account list" />}>
                <thead><tr><Th><T id="Pendaftar" en="Applicant" /></Th><Th><T id="Kredensial" en="Credentials" /></Th><Th><T id="Mendaftar" en="Registered" /></Th><Th><T id="Status" en="Status" /></Th><Th><T id="Keputusan" en="Decision" /></Th></tr></thead>
                <tbody>
                  {auditors.map((auditor) => {
                    const credentialUrl = validCredentialUrl(auditor.kredensial_url);
                    return (
                      <tr key={auditor.id_user} className="border-t border-border align-top">
                        <Td><span className="block font-bold">{auditor.nama}</span><span className="block break-all text-text-muted">{auditor.email}</span></Td>
                        <Td>{credentialUrl ? <a href={credentialUrl} target="_blank" rel="noreferrer" className="-ml-1 inline-flex min-h-11 items-center rounded-control px-1 font-semibold text-brand-ink underline underline-offset-4 hover:bg-brand-soft"><T id="Lihat kredensial" en="View credentials" /><span className="sr-only"> {auditor.nama} <T id="(tab baru)" en="(new tab)" /></span></a> : <span className="text-text-muted"><T id="Tidak tersedia" en="Unavailable" /></span>}</Td>
                        <Td><span className="tabular-nums"><LocalizedDate date={auditor.created_at} /></span></Td>
                        <Td><AccountStatusBadge status={auditor.status_akun} /></Td>
                        <Td>{auditor.status_akun === "pending" ? <div className="flex flex-wrap gap-2"><AuditorDecision id={auditor.id_user} status="active" /><AuditorDecision id={auditor.id_user} status="rejected" /></div> : <span className="text-text-muted">—</span>}</Td>
                      </tr>
                    );
                  })}
                </tbody>
              </TableWrap>
            </div>
          ) : <p className="mt-4 rounded-card border border-dashed border-outline bg-surface p-6 text-center text-base text-text-muted"><T id="Belum ada akun auditor." en="No auditor accounts yet." /></p>}
        </section>
      )}

      {tab === "reports" && (
        <section aria-labelledby="reports-title" className="mt-6">
          <h2 id="reports-title" className="text-2xl font-bold"><T id="Moderasi Laporan Publik" en="Public Report Moderation" /></h2>
          <p className="mt-1 text-base text-text-muted"><T id="Arsipkan laporan spam atau pulihkan laporan yang diarsipkan. Pemulihan mengembalikan status ke Menunggu Tinjauan." en="Archive spam reports or restore archived reports. Restored reports return to Pending Review." /></p>
          {reports.length ? (
            <div className="mt-4">
              <TableWrap labelId="reports-table-caption" caption={<T id="Antrean moderasi laporan" en="Report moderation queue" />}>
                <thead><tr><Th><T id="Gedung" en="Building" /></Th><Th><T id="Laporan" en="Report" /></Th><Th><T id="Konfirmasi" en="Confirmations" /></Th><Th><T id="Status" en="Status" /></Th><Th><T id="Moderasi" en="Moderation" /></Th></tr></thead>
                <tbody>
                  {reports.map((report) => (
                    <tr key={report.id_report} className="border-t border-border align-top">
                      <Td><Link href={`/institutions/${report.institution.id_institution}`} className="inline-flex min-h-11 items-center rounded-control bg-brand-strong px-2.5 font-display text-lg font-extrabold text-on-brand underline-offset-4 hover:underline">{report.institution.nama_institusi}</Link></Td>
                      <Td>
                        <span className="block font-bold">{report.judul_kendala}</span>
                        <span className="block text-text-muted"><LocalizedDate date={report.created_at} /> · <LocalizedText text={report.zone.nama_zona} /> · <LocalizedText text={report.detail_lokasi} /></span>
                        <details className="group mt-2 min-w-64">
                          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-control px-1 font-semibold text-brand-ink hover:bg-brand-soft [&::-webkit-details-marker]:hidden"><Icon name="expandMore" className="size-5 transition-transform group-open:rotate-180" /><T id="Deskripsi & foto" en="Description & photo" /></summary>
                          <p className="mt-2">{report.deskripsi}</p>
                          <EvidenceImage src={report.foto_bukti_url} alt={{ id: `Foto bukti: ${report.judul_kendala}`, en: `Evidence photo: ${report.judul_kendala}` }} width={320} height={220} className="mt-2 aspect-[3/2] w-full max-w-xs rounded-control border border-border object-cover" />
                        </details>
                        {report.alasan_tolak && <p className="mt-2 flex gap-2 rounded-control border-l-4 border-status-gagal-border bg-status-gagal-bg p-3 text-status-gagal"><Icon name="cancel" className="mt-0.5 size-5" /><span>{report.alasan_tolak}</span></p>}
                      </Td>
                      <Td><span className="inline-flex items-center gap-1 font-bold tabular-nums"><Icon name="thumbUp" className="size-5 text-brand-ink" />{report._count.confirmations}</span></Td>
                      <Td><StatusBadge kind="laporan" status={report.status_laporan} /></Td>
                      <Td><ReportModeration id={report.id_report} archived={report.status_laporan === "arsip"} /></Td>
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            </div>
          ) : <p className="mt-4 rounded-card border border-dashed border-outline bg-surface p-6 text-center text-base text-text-muted"><T id="Belum ada laporan publik." en="No public reports yet." /></p>}
        </section>
      )}
    </main>
  );
}

// Tabel: bisa digulir horizontal di HP; caption dibaca pembaca layar.
function TableWrap({ labelId, caption, children }: { labelId: string; caption: ReactNode; children: ReactNode }) {
  return (
    <div role="region" aria-labelledby={labelId} tabIndex={0} className="overflow-x-auto rounded-card border border-border bg-surface shadow-card">
      <table className="w-full min-w-[44rem] border-collapse text-left text-base">
        <caption id={labelId} className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}

function Th({ children }: { children: ReactNode }) {
  return <th scope="col" className="bg-surface-muted px-4 py-3 text-base font-bold text-text">{children}</th>;
}

function Td({ children }: { children: ReactNode }) {
  return <td className="px-4 py-3">{children}</td>;
}

// Badge status dengan ikon + teks, sehingga tidak bergantung pada warna saja.
const pill = "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-pill border px-2.5 py-1 text-xs font-bold";

function ActiveBadge({ active }: { active: boolean }) {
  return active
    ? <span className={`${pill} border-status-memenuhi-border bg-status-memenuhi-bg text-status-memenuhi`}><Icon name="checkCircle" /><T id="Aktif" en="Active" /></span>
    : <span className={`${pill} border-outline bg-surface-muted text-text-muted`}><Icon name="notApplicable" /><T id="Nonaktif" en="Inactive" /></span>;
}

function AccountStatusBadge({ status }: { status: string }) {
  if (status === "pending") return <span className={`${pill} border-status-belum-border bg-status-belum-bg text-status-belum`}><Icon name="schedule" /><T id="Menunggu" en="Pending" /></span>;
  if (status === "active") return <span className={`${pill} border-status-memenuhi-border bg-status-memenuhi-bg text-status-memenuhi`}><Icon name="checkCircle" /><T id="Aktif" en="Active" /></span>;
  if (status === "rejected") return <span className={`${pill} border-status-gagal-border bg-status-gagal-bg text-status-gagal`}><Icon name="cancel" /><T id="Ditolak" en="Rejected" /></span>;
  return <span className={`${pill} border-outline bg-surface-muted text-text-muted`}><Icon name="notApplicable" /><T id="Nonaktif" en="Inactive" /></span>;
}

function SummaryCard({ icon, label, en, value }: { icon: IconName; label: string; en: string; value: number }) {
  return (
    <div className="flex items-center gap-4 rounded-card border border-border border-l-4 border-l-brand-ink bg-surface p-card shadow-card">
      <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-control bg-brand-soft text-brand-ink"><Icon name={icon} className="size-6" /></span>
      <div className="flex flex-col-reverse">
        <dt className="text-base font-semibold text-text-muted"><T id={label} en={en} /></dt>
        <dd className="text-4xl font-extrabold tabular-nums">{value}</dd>
      </div>
    </div>
  );
}

export default function AdminDashboard({ searchParams }: PageProps<"/dashboard/admin">) {
  return <Suspense fallback={<main className="mx-auto max-w-6xl px-4 py-8"><p role="status"><T id="Memuat dashboard admin..." en="Loading admin dashboard..." /></p></main>}><AdminConsole searchParams={searchParams as SearchParams} /></Suspense>;
}
