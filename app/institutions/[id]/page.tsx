import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ComplianceBadge, ScoreBar } from "@/components/compliance";
import { InteractionButton } from "@/components/interaction-button";
import { ConfirmationButton } from "@/components/confirmation-button";
import { ReportForm } from "@/components/report-form";
import { SavedInstitutionButton } from "@/components/saved-institution-button";
import { EvidenceImage } from "@/components/evidence-image";
import { getCurrentUser } from "@/lib/dal";
import { FACILITIES } from "@/lib/facilities";
import { getInstitutionDetail } from "@/lib/institutions";
import { formatDate, formatScore, RESPONSE_CLASS, RESPONSE_LABEL, REPORT_STATUS_LABEL, TYPE_LABEL } from "@/lib/labels";
import { complianceFor } from "@/lib/scoring";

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
      <nav aria-label="Breadcrumb" className="mb-4 text-sm">
        <Link href="/" className="text-blue-800 underline">
          Direktori
        </Link>
        <span aria-hidden="true"> / </span>
        <span>{data.nama}</span>
      </nav>

      <header className="rounded-lg border border-gray-300 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-600">{TYPE_LABEL[data.jenis]}</p>
            <h1 className="mt-1 text-2xl font-extrabold leading-tight sm:text-3xl">{data.nama}</h1>
            <p className="mt-1 text-gray-800">{data.wilayah}</p>
            <p className="text-sm text-gray-700">{data.alamat}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {user?.role === "public_user" ? (
              <a href="#form-laporan" className="inline-flex items-center justify-center rounded border border-blue-800 bg-blue-800 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-900">
                Lapor Kendala
              </a>
            ) : (
              <InteractionButton viewer={viewer} callbackUrl={`${path}#form-laporan`} variant="primary">
                Lapor Kendala
              </InteractionButton>
            )}
            {user?.role === "public_user" ? (
              <SavedInstitutionButton institutionId={data.id} initialSaved={data.saved} />
            ) : (
              <InteractionButton viewer={viewer} callbackUrl={path}>Simpan Institusi</InteractionButton>
            )}
          </div>
        </div>

        {!user && (
          <p className="mt-4 rounded bg-blue-50 px-3 py-2 text-sm text-blue-950">
            Anda melihat halaman ini sebagai tamu (hanya baca).{" "}
            <Link href={`/login?callbackUrl=${encodeURIComponent(path)}`} className="font-semibold underline">
              Masuk
            </Link>{" "}
            atau{" "}
            <Link href={`/register?callbackUrl=${encodeURIComponent(path)}`} className="font-semibold underline">
              daftar
            </Link>{" "}
            untuk melapor, mengonfirmasi laporan, dan menyimpan institusi.
          </p>
        )}
      </header>

      {user?.role === "public_user" && (
        <ReportForm
          institutionId={data.id}
          zones={data.zones.map((zone) => ({ id: zone.id, nama: zone.nama }))}
        />
      )}

      <section aria-labelledby="skor" className="mt-6 rounded-lg border border-gray-300 bg-white p-5 shadow-sm">
        <h2 id="skor" className="text-xl font-bold">
          Skor Kepatuhan
        </h2>
        {data.audit ? (
          <>
            <div className="mt-3 flex flex-wrap items-center gap-4">
              <p className="text-5xl font-extrabold">
                {formatScore(data.skor)}
                <span className="text-lg font-semibold text-gray-600">/100</span>
              </p>
              <ComplianceBadge status={data.status} />
            </div>
            <div className="mt-3 max-w-xl">
              <ScoreBar score={data.skor} label="Skor kepatuhan total" />
            </div>

            <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <dt className="font-semibold text-gray-600">Audit terakhir</dt>
                <dd>{formatDate(data.audit.publishedAt)}</dd>
              </div>
              <div>
                <dt className="font-semibold text-gray-600">Periode</dt>
                <dd>{data.audit.periode}</dd>
              </div>
              <div>
                <dt className="font-semibold text-gray-600">Cakupan area</dt>
                <dd>{data.audit.area}</dd>
              </div>
              <div>
                <dt className="font-semibold text-gray-600">Auditor</dt>
                <dd>{data.audit.auditor}</dd>
              </div>
            </dl>

            {data.audit.rekomendasi && (
              <div className="mt-4 rounded border-l-4 border-blue-800 bg-blue-50 p-3 text-sm">
                <p className="font-semibold">Rekomendasi auditor</p>
                <p className="mt-1">{data.audit.rekomendasi}</p>
              </div>
            )}
          </>
        ) : (
          <p className="mt-3 rounded bg-gray-100 px-3 py-2 text-gray-700">
            Institusi ini belum memiliki audit resmi yang dipublikasikan.
          </p>
        )}
      </section>

      {data.audit && (
        <section aria-labelledby="zona" className="mt-6">
          <h2 id="zona" className="text-xl font-bold">
            Rincian Skor per Zona
          </h2>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            {data.zones.map((zone) => (
              <article key={zone.id} className="rounded-lg border border-gray-300 bg-white p-4 shadow-sm">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-bold">{zone.nama}</h3>
                  <p className="text-xl font-extrabold">
                    {zone.skor === null ? "-" : formatScore(zone.skor)}
                    {zone.skor !== null && <span className="text-xs font-semibold text-gray-600">/100</span>}
                  </p>
                </div>
                <p className="text-xs text-gray-600">Bobot zona {formatScore(zone.bobot)}%</p>
                {zone.skor !== null && (
                  <div className="mt-2">
                    <ScoreBar score={zone.skor} label={`Skor zona ${zone.nama}`} />
                  </div>
                )}
                <ul className="mt-3 space-y-2 text-sm">
                  {zone.items.map((item) => (
                    <li key={item.id}>
                      <div className="flex items-start justify-between gap-2">
                        <span>{item.nama}</span>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-bold ${RESPONSE_CLASS[item.status]}`}
                        >
                          {RESPONSE_LABEL[item.status]}
                        </span>
                      </div>
                      {item.catatan && item.status !== "memenuhi" && (
                        <p className="mt-0.5 text-xs text-gray-600">Catatan: {item.catatan}</p>
                      )}
                    </li>
                  ))}
                </ul>
                {zone.skor !== null && (
                  <p className="sr-only">Kategori zona: {complianceFor(zone.skor)}</p>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {data.audit && (
        <section aria-labelledby="fasilitas" className="mt-6 rounded-lg border border-gray-300 bg-white p-5 shadow-sm">
          <h2 id="fasilitas" className="text-xl font-bold">
            Fasilitas yang Memenuhi Standar
          </h2>
          {fasilitas.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {fasilitas.map((f) => (
                <li key={f.key} className="rounded border border-green-800 bg-green-100 px-3 py-1 text-sm font-semibold text-green-900">
                  {f.label}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-gray-700">Belum ada fasilitas utama yang memenuhi standar pada audit terakhir.</p>
          )}
        </section>
      )}

      <section aria-labelledby="laporan" className="mt-6">
        <h2 id="laporan" className="text-xl font-bold">
          Laporan Publik Terverifikasi
        </h2>
        <p className="text-sm text-gray-700">
          Laporan kendala dari pengunjung yang sudah ditinjau auditor, diurutkan dari konfirmasi terbanyak.
        </p>
        {data.reports.length === 0 ? (
          <p className="mt-3 rounded-lg border border-dashed border-gray-400 p-6 text-center text-gray-700">
            Belum ada laporan terverifikasi untuk institusi ini.
          </p>
        ) : (
          <ul className="mt-3 space-y-4">
            {data.reports.map((r) => (
              <li
                key={r.id}
                id={`laporan-${r.id}`}
                className="rounded-lg border border-gray-300 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="font-bold">{r.judul}</h3>
                  <span className="rounded-full border border-blue-800 bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-900">
                    {REPORT_STATUS_LABEL[r.status] ?? r.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-gray-600">
                  {r.zona} &middot; {r.lokasi} &middot; {formatDate(r.tanggal)}
                </p>
                <p className="mt-2 text-sm">{r.deskripsi}</p>
                <EvidenceImage
                  src={r.foto}
                  alt={`Foto bukti: ${r.judul}`}
                  width={560}
                  height={360}
                  className="mt-3 max-h-64 w-full rounded object-contain object-left"
                />
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  {!user ? (
                    <>
                      <InteractionButton viewer={viewer} callbackUrl={`${path}#laporan-${r.id}`}>
                        Konfirmasi / Saya Juga Mengalami
                      </InteractionButton>
                      <p className="text-sm font-semibold">{r.konfirmasi} konfirmasi</p>
                    </>
                  ) : user.role === "public_user" && r.idPelapor !== user.id ? (
                    <ConfirmationButton
                      reportId={r.id}
                      initialConfirmed={r.dikonfirmasiSaya}
                      initialCount={r.konfirmasi}
                    />
                  ) : (
                    <p className="text-sm font-semibold">
                      {r.idPelapor === user.id ? "Laporan Anda" : "Konfirmasi"} · {r.konfirmasi} konfirmasi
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
      <Suspense fallback={<p role="status">Memuat detail institusi...</p>}>
        <Detail params={params as Params} />
      </Suspense>
    </main>
  );
}
