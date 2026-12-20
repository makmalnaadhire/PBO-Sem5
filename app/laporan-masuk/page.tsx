import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { TombolTinjauLaporan } from "@/components/tombol-tinjau-laporan";
import { wajibPeran } from "@/lib/auth";
import {
  LABEL_JENIS_LAPORAN,
  LABEL_STATUS_LAPORAN,
  type StatusLaporan,
} from "@/lib/jenis-laporan";
import {
  laporanMenunggu,
  laporanSudahDitinjau,
  type LaporanMasuk,
} from "@/lib/laporan";
import { PERAN_AUDIT } from "@/lib/peran";
import { KATEGORI } from "@/lib/types";

export const metadata: Metadata = { title: "Laporan masuk" };

const LABEL_KATEGORI: Record<string, string> = Object.fromEntries(
  KATEGORI.map((k) => [k.id, k.label]),
);

const formatTanggal = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Makassar",
});

export default function HalamanLaporanMasuk() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Suspense fallback={<p>Memuat laporan masuk…</p>}>
        <IsiLaporanMasuk />
      </Suspense>
    </div>
  );
}

async function IsiLaporanMasuk() {
  // Dibaca segar pada tiap permintaan; hanya auditor/admin (selain itu 404).
  await connection();
  await wajibPeran("/laporan-masuk", ...PERAN_AUDIT);
  const [menunggu, ditinjau] = await Promise.all([
    laporanMenunggu(),
    laporanSudahDitinjau(),
  ]);

  return (
    <>
      <h1 className="text-3xl font-extrabold">Laporan masuk</h1>
      <p className="mt-2 text-muted-foreground">
        Laporan warga tidak memengaruhi skor atau status fasilitas. Laporan
        yang diterima tampil di halaman fasilitas, tanpa nama pelapor.
      </p>

      <section aria-labelledby="judul-menunggu" className="mt-8">
        <h2 id="judul-menunggu" className="text-2xl font-bold">
          Menunggu tinjauan ({menunggu.length})
        </h2>
        {menunggu.length === 0 ? (
          <p className="mt-3 rounded-xl border border-border bg-card p-5">
            Tidak ada laporan yang menunggu tinjauan.
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-4">
            {menunggu.map((l) => (
              <li key={l.id} className="rounded-xl border border-border bg-card p-5">
                <RincianLaporan laporan={l} />
                <TombolTinjauLaporan
                  id={l.id}
                  namaFasilitas={l.fasilitas?.nama ?? "fasilitas yang tidak ada di daftar"}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="judul-ditinjau" className="mt-10">
        <h2 id="judul-ditinjau" className="text-2xl font-bold">
          Sudah ditinjau
        </h2>
        <p className="mt-1 text-muted-foreground">20 laporan terbaru yang ditinjau.</p>
        {ditinjau.length === 0 ? (
          <p className="mt-3 rounded-xl border border-border bg-card p-5">
            Belum ada laporan yang ditinjau.
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-4">
            {ditinjau.map((l) => (
              <li key={l.id} className="rounded-xl border border-border bg-card p-5">
                <p className="mb-2 inline-flex rounded-md border border-input bg-muted px-3 py-1 font-semibold">
                  Status: {LABEL_STATUS_LAPORAN[l.status as StatusLaporan] ?? l.status}
                </p>
                <RincianLaporan laporan={l} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function RincianLaporan({ laporan: l }: { laporan: LaporanMasuk }) {
  return (
    <>
      <h3 className="text-lg font-bold">{l.fasilitas?.nama ?? "Tidak ada di daftar"}</h3>
      <dl className="mt-2 grid gap-x-4 gap-y-1 sm:grid-cols-[8rem_1fr]">
        <dt className="font-semibold">Jenis</dt>
        <dd>{LABEL_JENIS_LAPORAN[l.jenis] ?? l.jenis}</dd>
        <dt className="font-semibold">Kategori</dt>
        <dd>{l.kategori ? (LABEL_KATEGORI[l.kategori] ?? l.kategori) : "Tidak disebut"}</dd>
        <dt className="font-semibold">Tanggal</dt>
        <dd>
          <time dateTime={l.tanggal}>{formatTanggal.format(new Date(l.tanggal))}</time>
        </dd>
        <dt className="font-semibold">Pelapor</dt>
        <dd>{l.pelapor ?? "Akun sudah dihapus"}</dd>
        <dt className="font-semibold">Uraian</dt>
        {/* Teks biasa: React meng-escape isinya; jangan pakai dangerouslySetInnerHTML. */}
        <dd className="break-words whitespace-pre-wrap">{l.uraian}</dd>
      </dl>
    </>
  );
}
