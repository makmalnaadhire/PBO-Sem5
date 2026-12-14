import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ScoreBar, StatusBadge } from "@/components/compliance";
import { ConfirmationButton } from "@/components/confirmation-button";
import { FacilityGrid } from "@/components/facility-grid";
import { Icon } from "@/components/icons";
import { InteractionButton } from "@/components/interaction-button";
import { ReportCard } from "@/components/report-card";
import { ReportForm } from "@/components/report-form";
import { SavedInstitutionButton } from "@/components/saved-institution-button";
import { getCurrentUser } from "@/lib/dal";
import { failedFacilityIndicator } from "@/lib/facilities";
import { getInstitutionDetail } from "@/lib/institutions";
import { localizeCampusText } from "@/lib/localization";
import { COMPLIANCE_CLASS, formatScore, TYPE_LABEL, TYPE_LABEL_EN } from "@/lib/labels";
import { complianceFor } from "@/lib/scoring";
import { LocalizedDate, LocalizedNote, LocalizedText, T } from "@/components/ui-preferences";

type Params = Promise<{ id: string }>;

const jumpLink = "inline-flex min-h-11 items-center gap-2 rounded-control border border-outline bg-surface px-4 text-base font-semibold text-text hover:bg-brand-soft";

async function Detail({ params }: { params: Params }) {
  const { id: rawId } = await params;
  if (!/^\d+$/.test(rawId)) notFound();
  const id = Number(rawId);

  const user = await getCurrentUser();
  const data = await getInstitutionDetail(id, user?.id ?? null);
  if (!data) notFound();

  const viewer = user ? { role: user.role } : null;
  const path = `/institutions/${data.id}`;
  const audited = !!data.audit;
  // Peringatan akses vertikal hanya bila indikator lift pada audit published bernilai tidak_memenuhi.
  const liftIndicator = audited ? failedFacilityIndicator(data.zones.flatMap((zone) => zone.items), "lift") : null;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link href="/" className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-control px-2 text-base font-semibold text-brand-ink underline underline-offset-4 hover:bg-brand-soft">
          <Icon name="arrowBack" className="size-5" />
          <T id="Kembali ke Gedung Kampus" en="Back to Campus Buildings" />
        </Link>
        {data.audit && (
          <p className="rounded-control bg-brand-soft px-3 py-1.5 text-base text-brand-ink">
            <T id="Audit terakhir:" en="Last audited:" /> <span className="font-semibold tabular-nums"><LocalizedDate date={data.audit.publishedAt} /></span>
          </p>
        )}
      </div>

      {/* Kartu header: papan kode gedung (pengganti foto) + ringkasan audit. */}
      <section aria-labelledby="judul-gedung" className="grid overflow-hidden rounded-card border border-border border-t-4 border-t-accent bg-surface shadow-card lg:grid-cols-12">
        <div className="flex flex-col justify-between gap-6 bg-brand-strong p-card text-on-brand sm:p-6 lg:col-span-4">
          <p className="text-base font-semibold"><T id={TYPE_LABEL[data.jenis]} en={TYPE_LABEL_EN[data.jenis]} /></p>
          <h1 id="judul-gedung" className="self-start rounded-control bg-accent-fill px-4 py-2 font-display text-4xl font-extrabold tracking-wide text-on-accent sm:text-5xl">
            {data.nama}
          </h1>
          <p className="flex items-center gap-2 text-base font-semibold">
            <Icon name="stairs" className="size-5" />
            <LocalizedText text={data.wilayah} />
          </p>
        </div>

        <div className="flex flex-col gap-5 p-card sm:p-6 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 space-y-3">
              <StatusBadge kind="gedung" status={audited ? data.status : "belum"} />
              <p className="max-w-prose text-base text-text-muted"><LocalizedText text={data.alamat} /></p>
              {data.audit && (
                <p className="text-base text-text">
                  <T id="Diaudit oleh" en="Audited by" /> <span className="font-semibold">{data.audit.auditor}</span> · <T id="periode" en="period" /> <span className="tabular-nums">{data.audit.periode}</span>
                </p>
              )}
            </div>
            <div className={`min-w-36 rounded-card border px-5 py-3 text-center ${audited ? COMPLIANCE_CLASS[data.status] : "border-status-belum-border bg-status-belum-bg text-status-belum"}`}>
              <p className="text-base font-semibold"><T id="Skor audit" en="Audit score" /></p>
              {audited ? (
                <p className="text-5xl font-extrabold tabular-nums">{formatScore(data.skor)}<span className="text-base font-semibold">/100</span></p>
              ) : (
                <p className="text-5xl font-extrabold"><span aria-hidden="true">—</span><span className="sr-only"><T id="Belum ada skor" en="No score yet" /></span></p>
              )}
            </div>
          </div>

          {audited && (
            <ScoreBar score={data.skor} label={{ id: "Skor kepatuhan total", en: "Total compliance score" }} />
          )}

          {liftIndicator && (
            <div className="flex gap-3 rounded-card border border-status-sebagian-border bg-status-sebagian-bg p-4 text-status-sebagian">
              <Icon name="elevator" className="mt-0.5 size-6" />
              <div>
                <h2 className="text-lg font-bold"><T id="Keterbatasan akses vertikal" en="Vertical access limitation" /></h2>
                <p className="mt-1 text-base"><T id="Tidak ada lift, akses vertikal hanya tangga." en="No elevator, vertical access by stairs only." /></p>
                {liftIndicator.catatan && <p className="mt-1 text-base"><LocalizedNote text={liftIndicator.catatan} /></p>}
                <p className="mt-2 flex flex-wrap items-center gap-2 text-base">
                  <span><T id="Indikator:" en="Indicator:" /> <LocalizedText text={liftIndicator.nama} /></span>
                  <StatusBadge kind="jawaban" status={liftIndicator.status} />
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2 border-t border-border pt-4">
            {user?.role === "public_user" ? (
              <a href="#form-laporan" className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-control bg-brand px-4 text-base font-semibold text-on-brand hover:bg-brand-hover">
                <Icon name="report" className="size-5" />
                <T id="Lapor Kendala" en="Report a Barrier" />
              </a>
            ) : (
              <InteractionButton viewer={viewer} callbackUrl={`${path}#form-laporan`} variant="primary">
                <Icon name="report" className="size-5" />
                <T id="Lapor Kendala" en="Report a Barrier" />
              </InteractionButton>
            )}
            {user?.role === "public_user" ? (
              <SavedInstitutionButton institutionId={data.id} initialSaved={data.saved} />
            ) : (
              <InteractionButton viewer={viewer} callbackUrl={path}>
                <Icon name="bookmark" className="size-5" />
                <T id="Simpan Gedung" en="Save Building" />
              </InteractionButton>
            )}
          </div>

          {!user && (
            <p className="flex gap-2 rounded-control border border-outline bg-brand-soft px-3 py-2.5 text-base text-text">
              <Icon name="info" className="mt-0.5 size-5 text-brand-ink" />
              <span>
                <T id="Anda melihat halaman ini sebagai tamu (hanya baca)." en="You are viewing this page as a guest (read-only)." />{" "}
                <Link href={`/login?callbackUrl=${encodeURIComponent(path)}`} className="font-semibold underline">
                  <T id="Masuk" en="Sign in" />
                </Link>{" "}
                <T id="atau" en="or" />{" "}
                <Link href={`/register?callbackUrl=${encodeURIComponent(path)}`} className="font-semibold underline">
                  <T id="daftar" en="register" />
                </Link>{" "}
                <T id="untuk melapor, mengonfirmasi laporan, dan menyimpan gedung kampus." en="to report barriers, confirm reports, and save campus buildings." />
              </span>
            </p>
          )}
        </div>
      </section>

      {/* Tab lompat: tautan anchor biasa. */}
      <nav aria-labelledby="lompat-label" className="mt-6 flex flex-wrap gap-2">
        <span id="lompat-label" className="sr-only"><T id="Lompat ke bagian" en="Jump to section" /></span>
        <a href="#fasilitas" className={jumpLink}><Icon name="accessible" className="size-5" /><T id="Fasilitas" en="Facilities" /></a>
        <a href="#zona" className={jumpLink}><Icon name="editDocument" className="size-5" /><T id="Hasil Audit per Zona" en="Audit Results by Zone" /> <span className="tabular-nums">({data.zones.length})</span></a>
        <a href="#laporan" className={jumpLink}><Icon name="report" className="size-5" /><T id="Laporan Publik" en="Public Reports" /> <span className="tabular-nums">({data.reports.length})</span></a>
      </nav>

      <section id="fasilitas" aria-labelledby="fasilitas-judul" className="mt-8 scroll-mt-4">
        <h2 id="fasilitas-judul" className="text-2xl font-bold"><T id="Fasilitas" en="Facilities" /></h2>
        <p className="mt-1 text-base text-text-muted"><T id="Berdasarkan indikator audit yang dipublikasikan." en="Based on published audit indicators." /></p>
        <div className="mt-4">
          {audited ? <FacilityGrid available={data.fasilitas} variant="full" /> : <NotAuditedNote />}
        </div>
      </section>

      <section id="zona" aria-labelledby="zona-judul" className="mt-10 scroll-mt-4">
        <h2 id="zona-judul" className="text-2xl font-bold"><T id="Hasil Audit per Zona" en="Audit Results by Zone" /></h2>
        {data.audit ? (
          <>
            <dl className="mt-3 grid gap-x-4 gap-y-3 rounded-card border border-border bg-surface p-card text-base sm:grid-cols-2 lg:grid-cols-4">
              <div><dt className="font-semibold text-text-muted"><T id="Audit terakhir" en="Last audit" /></dt><dd className="tabular-nums"><LocalizedDate date={data.audit.publishedAt} /></dd></div>
              <div><dt className="font-semibold text-text-muted"><T id="Periode" en="Period" /></dt><dd className="tabular-nums">{data.audit.periode}</dd></div>
              <div><dt className="font-semibold text-text-muted"><T id="Cakupan area" en="Area covered" /></dt><dd>{data.audit.area}</dd></div>
              <div><dt className="font-semibold text-text-muted"><T id="Auditor" en="Auditor" /></dt><dd>{data.audit.auditor}</dd></div>
            </dl>
            {data.audit.rekomendasi && (
              <div className="mt-4 rounded-card border-l-4 border-brand-ink bg-brand-soft p-4 text-base">
                <h3 className="font-bold text-brand-ink"><T id="Rekomendasi auditor" en="Auditor recommendations" /></h3>
                <p className="mt-1"><LocalizedText text={data.audit.rekomendasi} /></p>
              </div>
            )}
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {data.zones.map((zone) => (
                <article key={zone.id} className="flex flex-col rounded-card border border-border bg-surface p-card shadow-card">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-lg leading-snug font-bold"><LocalizedText text={zone.nama} /></h3>
                    <p className="shrink-0 text-2xl font-extrabold tabular-nums">
                      {zone.skor === null ? (
                        <><span aria-hidden="true">—</span><span className="sr-only"><T id="Belum ada skor" en="No score yet" /></span></>
                      ) : (
                        <>{formatScore(zone.skor)}<span className="text-base font-semibold text-text-muted">/100</span></>
                      )}
                    </p>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-base text-text-muted">
                    <span><T id="Bobot zona" en="Zone weight" /> <span className="tabular-nums">{formatScore(zone.bobot)}%</span></span>
                    {zone.skor !== null && (
                      <span className="flex items-center gap-1.5">
                        <span><T id="Kategori zona:" en="Zone category:" /></span>
                        <StatusBadge kind="gedung" status={complianceFor(zone.skor)} />
                      </span>
                    )}
                  </div>
                  {zone.skor !== null && (
                    <div className="mt-3">
                      <ScoreBar score={zone.skor} label={{ id: `Skor zona ${zone.nama}`, en: `Zone score ${localizeCampusText(zone.nama, "en")}` }} />
                    </div>
                  )}
                  <ul className="mt-4 divide-y divide-border border-t border-border">
                    {zone.items.map((item) => (
                      <li key={item.id} className="py-3">
                        <div className="flex items-start justify-between gap-3">
                          <span className="text-base"><LocalizedText text={item.nama} /></span>
                          <StatusBadge kind="jawaban" status={item.status} />
                        </div>
                        {item.catatan && item.status !== "memenuhi" && (
                          <p className="mt-1 text-base text-text-muted"><T id="Catatan:" en="Note:" /> <LocalizedNote text={item.catatan} /></p>
                        )}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </>
        ) : (
          <div className="mt-4"><NotAuditedNote /></div>
        )}
      </section>

      <section id="laporan" aria-labelledby="laporan-judul" className="mt-10 scroll-mt-4">
        <h2 id="laporan-judul" className="text-2xl font-bold"><T id="Laporan Publik" en="Public Reports" /></h2>
        <p className="mt-1 text-base text-text-muted">
          <T id="Laporan kendala dari pengunjung yang sudah ditinjau auditor, diurutkan dari konfirmasi terbanyak." en="Visitor reports reviewed by auditors, ordered by most confirmations." />
        </p>
        {data.reports.length === 0 ? (
          <p className="mt-4 rounded-card border border-dashed border-outline bg-surface p-8 text-center text-base text-text-muted">
            <T id="Belum ada laporan terverifikasi untuk gedung ini." en="No verified reports for this building yet." />
          </p>
        ) : (
          <ul className="mt-4 space-y-4">
            {data.reports.map((r) => (
              <ReportCard
                key={r.id}
                id={`laporan-${r.id}`}
                title={r.judul}
                status={r.status}
                photo={r.foto}
                description={r.deskripsi}
                meta={<><LocalizedDate date={r.tanggal} /> · <LocalizedText text={r.zona} /> · <LocalizedText text={r.lokasi} /></>}
                actions={
                  !user ? (
                    <>
                      <InteractionButton viewer={viewer} callbackUrl={`${path}#laporan-${r.id}`}>
                        <Icon name="thumbUp" className="size-5" />
                        <T id="Konfirmasi / Saya Juga Mengalami" en="Confirm / I Experienced This Too" />
                      </InteractionButton>
                      <p className="text-base font-semibold"><span className="tabular-nums">{r.konfirmasi}</span> <T id="konfirmasi" en="confirmations" /></p>
                    </>
                  ) : user.role === "public_user" && r.idPelapor !== user.id ? (
                    <ConfirmationButton reportId={r.id} initialConfirmed={r.dikonfirmasiSaya} initialCount={r.konfirmasi} />
                  ) : (
                    <p className="flex items-center gap-1.5 text-base font-semibold">
                      <Icon name="thumbUp" className="size-5" />
                      {r.idPelapor === user.id ? <T id="Laporan Anda" en="Your report" /> : <T id="Konfirmasi" en="Confirmation" />} · <span className="tabular-nums">{r.konfirmasi}</span> <T id="konfirmasi" en="confirmations" />
                    </p>
                  )
                }
              />
            ))}
          </ul>
        )}

        {user?.role === "public_user" && (
          <ReportForm institutionId={data.id} zones={data.zones.map((zone) => ({ id: zone.id, nama: zone.nama }))} />
        )}
      </section>
    </>
  );
}

function NotAuditedNote() {
  return (
    <p className="flex items-start gap-2 rounded-card border border-dashed border-outline bg-surface-muted px-4 py-3 text-base text-text-muted">
      <Icon name="schedule" className="mt-0.5 size-5" />
      <T id="Gedung ini belum memiliki audit resmi yang dipublikasikan." en="This building has no published official audit yet." />
    </p>
  );
}

export default function InstitutionPage({ params }: PageProps<"/institutions/[id]">) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <Suspense fallback={<p role="status"><T id="Memuat detail gedung..." en="Loading building details..." /></p>}>
        <Detail params={params as Params} />
      </Suspense>
    </main>
  );
}
