import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CheckIcon, MinusIcon, XIcon } from "lucide-react";
import { StatusBadge, StatusIcon } from "@/components/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { adaDrafAudit } from "@/lib/audit";
import { penggunaSaatIni } from "@/lib/auth";
import { PERAN_AUDIT } from "@/lib/peran";
import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { LABEL_JENIS_LAPORAN } from "@/lib/jenis-laporan";
import { laporanDiterimaFasilitas, type LaporanPublik } from "@/lib/laporan";
import { detailFasilitas, idFasilitas } from "@/lib/queries";
import {
  adaKritisGagal,
  rekapButir,
  skorKategori,
  skorTotal,
  statusDariSkor,
  statusKategori,
  type RekapButir,
  type StatusTerhitung,
} from "@/lib/skor";
import { INFO_STATUS } from "@/lib/status";
import {
  KATEGORI,
  type AuditFasilitas,
  type Butir,
  type Fasilitas,
  type HasilButir,
} from "@/lib/types";

export async function generateStaticParams() {
  return (await idFasilitas()).map((id) => ({ id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/fasilitas/[id]">): Promise<Metadata> {
  const { id } = await params;
  const detail = await detailFasilitas(id);
  return { title: detail?.fasilitas.nama ?? "Fasilitas tidak ditemukan" };
}

const formatTanggal = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const WARNA_BAR: Record<StatusTerhitung, string> = {
  aksesibel: "bg-status-aksesibel",
  sebagian: "bg-status-sebagian",
  tidak: "bg-status-tidak",
};

const WARNA_TEKS: Record<StatusTerhitung, string> = {
  aksesibel: "text-status-aksesibel",
  sebagian: "text-status-sebagian",
  tidak: "text-status-tidak",
};

const URUTAN_HASIL: Record<HasilButir, number> = {
  tidak: 0,
  ya: 1,
  "tidak-berlaku": 2,
};

const PREFIKS_HASIL: Record<HasilButir, string> = {
  ya: "Memenuhi: ",
  tidak: "Tidak memenuhi: ",
  "tidak-berlaku": "Tidak berlaku: ",
};

const KELAS_TAUTAN =
  "inline-flex min-h-11 items-center rounded-md font-semibold text-primary underline underline-offset-4 hover:text-primary-hover hover:decoration-2";

function formatUkuran({ nilai, satuan }: NonNullable<Butir["ukuran"]>) {
  return satuan === "rasio" ? `1:${nilai}` : `${nilai} ${satuan}`;
}

export default async function HalamanDetailFasilitas({
  params,
}: PageProps<"/fasilitas/[id]">) {
  const { id } = await params;
  const detail = await detailFasilitas(id);
  if (!detail) notFound();
  const { fasilitas, audit } = detail;
  const laporan = await laporanDiterimaFasilitas(fasilitas.id);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <nav aria-label="Remah roti">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link href="/peta" className={KELAS_TAUTAN}>
              Peta
            </Link>
          </li>
          <li aria-hidden="true" className="text-muted-foreground">
            /
          </li>
          <li>
            <span aria-current="page" className="font-semibold">
              {fasilitas.nama}
            </span>
          </li>
        </ol>
      </nav>

      {/* Urutan DOM = urutan baca di mobile (judul, status, tombol, isi). Di ≥1024px
          panel status dan tombol pindah ke kolom kanan lewat penempatan grid. */}
      <div className="mt-4 grid gap-x-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <header className="lg:col-start-1 lg:row-start-1">
        <p className="text-sm font-semibold tracking-wider text-muted-foreground uppercase">
          {fasilitas.jenis} · {fasilitas.kecamatan}
        </p>
        <h1 className="mt-1 text-3xl font-extrabold">{fasilitas.nama}</h1>
        <p className="mt-3 inline-flex rounded-md border border-input bg-muted px-3 py-2 font-semibold text-foreground">
          Data contoh — belum hasil audit lapangan
        </p>
      </header>

      <div className="lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
      <PanelStatus fasilitas={fasilitas} audit={audit} />

      {/* Membaca sesi per permintaan; tanpa fallback supaya tombol tidak
          pernah masuk ke shell statis yang dilihat semua orang. */}
      <Suspense fallback={null}>
        <TombolAudit fasilitasId={fasilitas.id} />
      </Suspense>
      </div>

      <div className="min-w-0 lg:col-start-1 lg:row-start-2">
      {audit ? (
        <>
          <SkorPerKategori butir={audit.butir} />
          <TemuanLapangan butir={audit.butir} />
        </>
      ) : (
        <section
          aria-labelledby="judul-rincian"
          className="mt-8 rounded-xl border border-border bg-card p-5"
        >
          <h2 id="judul-rincian" className="text-xl font-bold">
            Rincian audit belum tersedia
          </h2>
          <p className="mt-2">
            {fasilitas.status === "belum"
              ? "Fasilitas ini belum diaudit."
              : "Rincian per kategori belum dimasukkan pada data contoh."}
          </p>
        </section>
      )}

      <LaporanWarga laporan={laporan} />

      <Link href="/peta" className={`mt-10 gap-2 ${KELAS_TAUTAN}`}>
        <span aria-hidden="true">←</span> Kembali ke peta
      </Link>
      </div>
      </div>
    </div>
  );
}

const LABEL_KATEGORI: Record<string, string> = Object.fromEntries(
  KATEGORI.map((k) => [k.id, k.label]),
);

/** Laporan warga yang sudah diterima auditor. Disembunyikan bila kosong. */
function LaporanWarga({ laporan }: { laporan: LaporanPublik[] }) {
  if (laporan.length === 0) return null;
  return (
    <section aria-labelledby="judul-laporan-warga" className="mt-10">
      <h2 id="judul-laporan-warga" className="text-2xl font-bold">
        Laporan warga
      </h2>
      <p className="mt-2 inline-flex rounded-md border border-input bg-muted px-3 py-2 font-semibold text-foreground">
        Laporan warga — bukan hasil audit dan tidak memengaruhi skor.
      </p>
      <ul className="mt-4 flex flex-col gap-3">
        {laporan.map((l) => (
          <li key={l.id} className="rounded-xl border border-border bg-card p-5">
            <p className="font-semibold">
              <time dateTime={l.tanggal}>{formatTanggal.format(new Date(l.tanggal))}</time>
              {" · "}
              {LABEL_JENIS_LAPORAN[l.jenis] ?? l.jenis}
              {l.kategori && <> · {LABEL_KATEGORI[l.kategori] ?? l.kategori}</>}
            </p>
            {/* Teks biasa; React meng-escape isinya. */}
            <p className="mt-1 break-words whitespace-pre-wrap">{l.uraian}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function TautanAudit({ fasilitasId, teks }: { fasilitasId: string; teks: string }) {
  return (
    <Link
      href={`/audit/${fasilitasId}`}
      prefetch={false}
      className={cn(buttonVariants({ variant: "outline" }), "text-base")}
    >
      {teks}
    </Link>
  );
}

/**
 * Hanya untuk auditor/admin. Sesi dan ada-tidaknya draf dibaca per
 * permintaan; sisa halaman tetap prerender.
 */
async function TombolAudit({ fasilitasId }: { fasilitasId: string }) {
  const pengguna = await penggunaSaatIni();
  if (!pengguna || !PERAN_AUDIT.includes(pengguna.peran)) return null;
  const adaDraf = await adaDrafAudit(fasilitasId);
  return (
    <div className="mt-4">
      <TautanAudit
        fasilitasId={fasilitasId}
        teks={adaDraf ? "Lanjutkan audit" : "Mulai audit"}
      />
    </div>
  );
}

function PanelStatus({
  fasilitas,
  audit,
}: {
  fasilitas: Fasilitas;
  audit: AuditFasilitas | undefined;
}) {
  let status = fasilitas.status;
  let skor = fasilitas.skor;
  let rekap: RekapButir | null = null;

  if (audit) {
    rekap = rekapButir(audit.butir);
    skor = skorTotal(audit.butir);
    status =
      skor === null ? "belum" : statusDariSkor(skor, adaKritisGagal(audit.butir));
  }

  return (
    <section
      aria-label="Status aksesibilitas"
      className="mt-6 flex flex-col gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:gap-8 lg:mt-0 lg:flex-col lg:items-start lg:gap-4"
    >
      <StatusBadge status={status} className="px-4 py-2 text-lg" />

      <p className="flex items-baseline gap-2">
        {skor === null ? (
          <span className="text-lg font-semibold">Belum ada skor</span>
        ) : (
          <>
            <span className="sr-only">Skor: </span>
            <span className="text-4xl font-extrabold">{skor}</span>
            <span className="text-lg font-semibold text-muted-foreground">
              / 100
            </span>
          </>
        )}
      </p>

      <p className="text-muted-foreground">
        {fasilitas.tanggalAudit ? (
          <>
            Diaudit{" "}
            <time dateTime={fasilitas.tanggalAudit}>
              {formatTanggal.format(new Date(fasilitas.tanggalAudit))}
            </time>
            {audit && <> oleh {audit.auditor}</>}
            {rekap && (
              <>
                {" "}
                · {rekap.berlaku} butir dinilai, {rekap.tidakBerlaku} tidak
                berlaku
              </>
            )}
          </>
        ) : (
          "Belum ada tanggal audit"
        )}
      </p>
    </section>
  );
}

function SkorPerKategori({ butir }: { butir: Butir[] }) {
  return (
    <section aria-labelledby="judul-skor-kategori" className="mt-10">
      <h2 id="judul-skor-kategori" className="text-2xl font-bold">
        Skor per kategori
      </h2>

      <div className="mt-4 rounded-xl border border-border bg-card p-2">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Kategori</TableHead>
              <TableHead scope="col">Skor</TableHead>
              <TableHead scope="col">Status</TableHead>
              <TableHead scope="col">Butir terpenuhi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {KATEGORI.map((k) => {
              const rekap = rekapButir(butir.filter((b) => b.kategori === k.id));
              const skor = skorKategori(butir, k.id);
              const status = skor === null ? null : statusKategori(skor);

              return (
                <TableRow key={k.id}>
                  <TableHead scope="row" className="font-semibold">
                    {k.label}
                  </TableHead>
                  <TableCell>
                    {skor === null || status === null ? (
                      <span className="text-muted-foreground">
                        Tidak berlaku
                      </span>
                    ) : (
                      <div className="flex items-center gap-3">
                        <div
                          aria-hidden="true"
                          className="h-2.5 w-32 overflow-hidden rounded-full border border-input bg-muted"
                        >
                          <div
                            className={`h-full ${WARNA_BAR[status]}`}
                            style={{ width: `${skor}%` }}
                          />
                        </div>
                        <span className="font-semibold">{skor} / 100</span>
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    {status === null ? (
                      <span className="text-muted-foreground">
                        Tidak berlaku
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5">
                        <StatusIcon
                          status={status}
                          className={WARNA_TEKS[status]}
                        />
                        {INFO_STATUS[status].label}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    {rekap.ya} dari {rekap.berlaku}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <p className="mt-3 text-sm text-muted-foreground">
        Rumus: skor kategori = butir memenuhi ÷ (butir memenuhi + butir tidak
        memenuhi) × 100, dibulatkan. Butir yang tidak berlaku tidak dihitung.
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        Acuan butir: Permen PUPR No. 14/PRT/M/2017
      </p>
    </section>
  );
}

function IkonHasil({ hasil }: { hasil: HasilButir }) {
  const kelas = "mt-0.5 size-5 shrink-0";
  if (hasil === "ya") {
    return (
      <CheckIcon aria-hidden="true" className={`${kelas} text-status-aksesibel`} />
    );
  }
  if (hasil === "tidak") {
    return <XIcon aria-hidden="true" className={`${kelas} text-status-tidak`} />;
  }
  return <MinusIcon aria-hidden="true" className={`${kelas} text-status-belum`} />;
}

function TemuanLapangan({ butir }: { butir: Butir[] }) {
  const kategoriTerisi = KATEGORI.map((k) => ({
    ...k,
    butir: butir
      .filter((b) => b.kategori === k.id)
      .sort((a, b) => URUTAN_HASIL[a.hasil] - URUTAN_HASIL[b.hasil]),
  })).filter((k) => k.butir.length > 0);

  return (
    <section aria-labelledby="judul-temuan" className="mt-10">
      <h2 id="judul-temuan" className="text-2xl font-bold">
        Temuan di lapangan
      </h2>

      <div className="mt-4 grid items-start gap-4 md:grid-cols-2">
        {kategoriTerisi.map((k) => (
          <article
            key={k.id}
            className="rounded-xl border border-border bg-card p-5"
          >
            <h3 className="text-lg font-bold">{k.label}</h3>
            <ul className="mt-3 flex flex-col gap-3">
              {k.butir.map((b) => (
                <li key={b.id} className="flex gap-2">
                  <IkonHasil hasil={b.hasil} />
                  <div>
                    <p>
                      <span className="sr-only">{PREFIKS_HASIL[b.hasil]}</span>
                      {b.teks}
                      {b.ukuran && (
                        <>
                          : <strong>{formatUkuran(b.ukuran)}</strong>{" "}
                          <span className="text-muted-foreground">
                            (syarat {b.ukuran.syarat})
                          </span>
                        </>
                      )}
                      {b.kritis && (
                        <span className="ml-2 inline-flex rounded-full border border-input px-2 py-0.5 align-middle text-sm font-semibold">
                          Butir kritis
                        </span>
                      )}
                    </p>
                    {b.catatan && (
                      <p className="text-sm text-muted-foreground">
                        {b.catatan}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}
