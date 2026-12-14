import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ComplianceBadge, Icon, ReportStatusBadge, ResponseBadge, ScoreBar } from "@/components/compliance";
import { InteractionButton } from "@/components/interaction-button";
import { ConfirmationButton } from "@/components/confirmation-button";
import { ReportForm } from "@/components/report-form";
import { SavedInstitutionButton } from "@/components/saved-institution-button";
import { EvidenceImage } from "@/components/evidence-image";
import { getCurrentUser } from "@/lib/dal";
import { FACILITIES } from "@/lib/facilities";
import { getInstitutionDetail } from "@/lib/institutions";
import { localizeCampusText } from "@/lib/localization";
import { formatScore, TYPE_LABEL, TYPE_LABEL_EN } from "@/lib/labels";
import { complianceFor } from "@/lib/scoring";
import { LocalizedDate, LocalizedNote, LocalizedText, T } from "@/components/ui-preferences";

type Params = Promise<{ id: string }>;

async function Detail({ params }: { params: Params }) {
  const { id: rawId } = await params;
  if (!/^\d+$/.test(rawId)) notFound();
  const id = Number(rawId);

  const user = await getCurrentUser();
  const data = await getInstitutionDetail(id, user?.id ?? null);
  if (!data) notFound();

  const viewer = user ? { role: user.role } : null;
  const path = `/institutions/${data.id}`;
  const fasilitas = FACILITIES.filter((f) => data.fasilitas.includes(f.key));

  return (
    <>
      <nav aria-labelledby="breadcrumb-label" className="mb-3 flex flex-wrap items-center gap-1 text-sm">
        <span id="breadcrumb-label" className="sr-only"><T id="Jejak navigasi" en="Breadcrumb" /></span>
        <Link href="/" className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-control px-2 font-semibold text-brand-ink underline underline-offset-4 hover:bg-brand-soft">
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 3.5 5.5 8l4.5 4.5" /></svg>
          <T id="Gedung Kampus" en="Campus Buildings" />
        </Link>
        <span aria-hidden="true" className="text-text-muted">/</span>
        <span aria-current="page" className="px-1 text-text-muted">{data.nama}</span>
      </nav>

      <header className="rounded-panel border border-border border-l-8 border-l-brand-ink bg-surface p-card shadow-card sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-brand-ink"><T id={TYPE_LABEL[data.jenis]} en={TYPE_LABEL_EN[data.jenis]} /></p>
            <h1 className="mt-1 text-2xl font-extrabold leading-tight sm:text-3xl">{data.nama}</h1>
            <p className="mt-2 font-semibold text-text"><LocalizedText text={data.wilayah} /></p>
            <p className="mt-1 max-w-2xl text-sm text-text-muted"><LocalizedText text={data.alamat} /></p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            {user?.role === "public_user" ? (
              <a href="#form-laporan" className="inline-flex min-h-11 items-center justify-center rounded-control border border-brand-ink bg-brand px-4 text-sm font-semibold text-on-brand hover:bg-brand-hover">
              <T id="Lapor Kendala" en="Report a Barrier" />
              </a>
            ) : (
              <InteractionButton viewer={viewer} callbackUrl={`${path}#form-laporan`} variant="primary">
                <T id="Lapor Kendala" en="Report a Barrier" />
              </InteractionButton>
            )}
            {user?.role === "public_user" ? (
              <SavedInstitutionButton institutionId={data.id} initialSaved={data.saved} />
            ) : (
              <InteractionButton viewer={viewer} callbackUrl={path}><T id="Simpan Gedung" en="Save Building" /></InteractionButton>
            )}
          </div>
        </div>

        {!user && (
          <p className="mt-5 flex gap-2 rounded-control border border-brand-ink/30 bg-brand-soft px-3 py-2.5 text-sm text-text">
            <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-0.5 size-4 shrink-0 text-brand-ink" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 2.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11ZM8 7.3v3.5M8 5.2v.1" /></svg>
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
      </header>

      {user?.role === "public_user" && (
        <ReportForm
          institutionId={data.id}
          zones={data.zones.map((zone) => ({ id: zone.id, nama: zone.nama }))}
        />
      )}

      <section aria-labelledby="skor" className="mt-6 rounded-card border border-border bg-surface p-card shadow-card sm:p-6">
        <h2 id="skor" className="text-xl font-bold">
          <T id="Skor Kepatuhan" en="Compliance Score" />
        </h2>
        {data.audit ? (
          <>
            <div className="mt-3 flex flex-wrap items-center gap-4">
              <p className="text-5xl font-extrabold">
                {formatScore(data.skor)}
                <span className="text-lg font-semibold text-text-muted">/100</span>
              </p>
              <ComplianceBadge status={data.status} />
            </div>
            <div className="mt-3 max-w-xl">
              <ScoreBar score={data.skor} label={{ id: "Skor kepatuhan total", en: "Total compliance score" }} />
            </div>

            <dl className="mt-5 grid gap-x-4 gap-y-3 border-t border-border pt-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <dt className="font-semibold text-text-muted"><T id="Audit terakhir" en="Last audit" /></dt>
                <dd><LocalizedDate date={data.audit.publishedAt} /></dd>
              </div>
              <div>
                <dt className="font-semibold text-text-muted"><T id="Periode" en="Period" /></dt>
                <dd>{data.audit.periode}</dd>
              </div>
              <div>
                <dt className="font-semibold text-text-muted"><T id="Cakupan area" en="Area covered" /></dt>
                <dd>{data.audit.area}</dd>
              </div>
              <div>
                <dt className="font-semibold text-text-muted"><T id="Auditor" en="Auditor" /></dt>
                <dd>{data.audit.auditor}</dd>
              </div>
            </dl>

            {data.audit.rekomendasi && (
              <div className="mt-5 rounded-control border-l-4 border-brand-ink bg-brand-soft p-4 text-sm">
                <p className="font-semibold text-brand-ink"><T id="Rekomendasi auditor" en="Auditor recommendations" /></p>
                <p className="mt-1"><LocalizedText text={data.audit.rekomendasi} /></p>
              </div>
            )}
          </>
        ) : (
          <p className="mt-3 flex items-center gap-2 rounded-control border border-dashed border-border-strong bg-surface-muted px-3 py-3 text-text-muted">
            <Icon name="clock" className="size-4" />
            <T id="Gedung ini belum memiliki audit resmi yang dipublikasikan." en="This building has no published official audit yet." />
          </p>
        )}
      </section>

      {data.audit && (
        <section aria-labelledby="zona" className="mt-6">
          <h2 id="zona" className="text-xl font-bold">
            <T id="Rincian Skor per Zona" en="Score by Zone" />
          </h2>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            {data.zones.map((zone) => (
              <article key={zone.id} className="flex flex-col rounded-card border border-border bg-surface p-card shadow-card">
                <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-bold"><LocalizedText text={zone.nama} /></h3>
                  <p className="text-xl font-extrabold">
                    {zone.skor === null ? "-" : formatScore(zone.skor)}
                    {zone.skor !== null && <span className="text-xs font-semibold text-text-muted">/100</span>}
                  </p>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <p className="text-xs text-text-muted"><T id="Bobot zona" en="Zone weight" /> {formatScore(zone.bobot)}%</p>
                  {zone.skor !== null && (
                    <p className="flex items-center gap-1.5 text-xs text-text-muted">
                      <span><T id="Kategori zona:" en="Zone category:" /></span>
                      <ComplianceBadge status={complianceFor(zone.skor)} />
                    </p>
                  )}
                </div>
                {zone.skor !== null && (
                  <div className="mt-3">
                    <ScoreBar score={zone.skor} label={{ id: `Skor zona ${zone.nama}`, en: `Zone score ${localizeCampusText(zone.nama, "en")}` }} />
                  </div>
                )}
                <ul className="mt-4 divide-y divide-border border-t border-border text-sm">
                  {zone.items.map((item) => (
                    <li key={item.id} className="py-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <span><LocalizedText text={item.nama} /></span>
                        <ResponseBadge status={item.status} />
                      </div>
                      {item.catatan && item.status !== "memenuhi" && (
                        <p className="mt-1 text-xs text-text-muted"><T id="Catatan:" en="Note:" /> <LocalizedNote text={item.catatan} /></p>
                      )}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>
      )}

      {data.audit && (
        <section aria-labelledby="fasilitas" className="mt-6 rounded-card border border-border bg-surface p-card shadow-card sm:p-6">
          <h2 id="fasilitas" className="text-xl font-bold">
            <T id="Fasilitas yang Memenuhi Standar" en="Facilities Meeting Standards" />
          </h2>
          {fasilitas.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {fasilitas.map((f) => (
                <li key={f.key} className="inline-flex items-center gap-1.5 rounded-pill border border-status-memenuhi-border bg-status-memenuhi-bg px-3 py-1.5 text-sm font-semibold text-status-memenuhi">
                  <Icon name="check" />
                  <T id={f.label} en={f.labelEn} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-text-muted"><T id="Belum ada fasilitas utama yang memenuhi standar pada audit terakhir." en="No key facilities met standards in the latest audit." /></p>
          )}
        </section>
      )}

      <section aria-labelledby="laporan" className="mt-6">
        <h2 id="laporan" className="text-xl font-bold">
          <T id="Laporan Publik Terverifikasi" en="Verified Public Reports" />
        </h2>
        <p className="mt-1 text-sm text-text-muted">
          <T id="Laporan kendala dari pengunjung yang sudah ditinjau auditor, diurutkan dari konfirmasi terbanyak." en="Visitor reports reviewed by auditors, ordered by most confirmations." />
        </p>
        {data.reports.length === 0 ? (
          <p className="mt-3 rounded-card border border-dashed border-border-strong bg-surface p-8 text-center text-text-muted">
            <T id="Belum ada laporan terverifikasi untuk gedung ini." en="No verified reports for this building yet." />
          </p>
        ) : (
          <ul className="mt-3 space-y-4">
            {data.reports.map((r) => (
              <li
                key={r.id}
                id={`laporan-${r.id}`}
                className="rounded-card border border-border bg-surface p-card shadow-card"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="font-bold">{r.judul}</h3>
                  <ReportStatusBadge status={r.status} />
                </div>
                <p className="mt-1 text-xs text-text-muted">
                  <LocalizedText text={r.zona} /> &middot; <LocalizedText text={r.lokasi} /> &middot; <LocalizedDate date={r.tanggal} />
                </p>
                <p className="mt-2 text-sm">{r.deskripsi}</p>
                <EvidenceImage
                  src={r.foto}
                  alt={{ id: `Foto bukti: ${r.judul}`, en: `Evidence photo: ${r.judul}` }}
                  width={560}
                  height={360}
                  className="mt-3 max-h-64 w-full rounded-control object-contain object-left"
                />
                <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-4">
                  {!user ? (
                    <>
                      <InteractionButton viewer={viewer} callbackUrl={`${path}#laporan-${r.id}`}>
                        <T id="Konfirmasi / Saya Juga Mengalami" en="Confirm / I Experienced This Too" />
                      </InteractionButton>
                      <p className="text-sm font-semibold">{r.konfirmasi} <T id="konfirmasi" en="confirmations" /></p>
                    </>
                  ) : user.role === "public_user" && r.idPelapor !== user.id ? (
                    <ConfirmationButton
                      reportId={r.id}
                      initialConfirmed={r.dikonfirmasiSaya}
                      initialCount={r.konfirmasi}
                    />
                  ) : (
                    <p className="text-sm font-semibold">
                      {r.idPelapor === user.id ? <T id="Laporan Anda" en="Your report" /> : <T id="Konfirmasi" en="Confirmation" />} · {r.konfirmasi} <T id="konfirmasi" en="confirmations" />
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export default function InstitutionPage({ params }: PageProps<"/institutions/[id]">) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <Suspense fallback={<p role="status"><T id="Memuat detail gedung..." en="Loading building details..." /></p>}>
        <Detail params={params as Params} />
      </Suspense>
    </main>
  );
}
