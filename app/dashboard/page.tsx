import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge, StatusIcon } from "@/components/status-badge";
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { dataDashboard, urutkanUntukTabel } from "@/lib/dashboard";
import type { SumberStatus } from "@/lib/queries";
import { statusKategori } from "@/lib/skor";
import { INFO_STATUS, URUTAN_STATUS } from "@/lib/status";
import type { StatusAkses } from "@/lib/types";

export const metadata: Metadata = { title: "Dashboard" };

const WARNA_IKON: Record<StatusAkses, string> = {
  aksesibel: "text-status-aksesibel",
  sebagian: "text-status-sebagian",
  tidak: "text-status-tidak",
  belum: "text-status-belum",
};

const WARNA_BAR = {
  aksesibel: "bg-status-aksesibel",
  sebagian: "bg-status-sebagian",
  tidak: "bg-status-tidak",
} as const;

const LABEL_SUMBER: Record<SumberStatus, string> = {
  audit: "hasil audit",
  contoh: "data contoh",
  belum: "belum ada",
};

// Rata-rata ditampilkan satu angka desimal dengan koma (setengah ke atas);
// skor per fasilitas tetap bilangan bulat seperti di beranda dan detail.
const formatRata = new Intl.NumberFormat("id-ID", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  roundingMode: "halfExpand",
});

const formatTanggal = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const KELAS_TAUTAN =
  "font-semibold text-primary underline underline-offset-4 hover:text-primary-hover hover:decoration-2";

const KELAS_REGION =
  "mt-4 overflow-x-auto rounded-xl border border-border bg-card p-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring";

export default async function HalamanDashboard() {
  const data = await dataDashboard();
  const urutan = urutkanUntukTabel(data.fasilitas);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-extrabold">Dashboard aksesibilitas</h1>
      <p className="mt-3 inline-flex rounded-md border border-input bg-muted px-3 py-2 font-semibold text-foreground">
        Data contoh — belum hasil audit lapangan
      </p>

      <section aria-labelledby="judul-status" className="mt-10">
        <h2 id="judul-status" className="text-2xl font-bold">
          Fasilitas per status
        </h2>
        <p className="mt-2 text-muted-foreground">
          Dari {data.fasilitas.length} fasilitas terdaftar.
        </p>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {URUTAN_STATUS.map((status) => (
            <li
              key={status}
              className="flex flex-col gap-1 rounded-xl border border-border bg-card p-5"
            >
              <span className="text-4xl font-extrabold">
                {data.jumlahPerStatus[status]}
              </span>
              <span className="inline-flex items-center gap-2 font-semibold">
                <StatusIcon status={status} className={`size-5 ${WARNA_IKON[status]}`} />
                {INFO_STATUS[status].label}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="judul-kategori" className="mt-12">
        <h2 id="judul-kategori" className="text-2xl font-bold">
          Skor rata-rata per kategori
        </h2>
        <p className="mt-2 text-muted-foreground">
          Dari {data.jumlahAuditRinci} audit selesai yang punya rincian butir.
          Kategori yang seluruh butirnya tidak berlaku pada suatu audit tidak
          ikut dihitung untuk kategori itu.
        </p>
        <div
          role="region"
          aria-label="Tabel skor rata-rata per kategori, dapat digulir mendatar"
          tabIndex={0}
          className={KELAS_REGION}
        >
          <table className="w-full min-w-[32rem] caption-bottom text-base">
            <caption className="mt-2 text-left text-sm text-muted-foreground">
              Rata-rata skor kategori (0 sampai 100) dari audit selesai.
            </caption>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Kategori</TableHead>
                <TableHead scope="col">Rata-rata</TableHead>
                <TableHead scope="col">Jumlah audit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.rataKategori.map((k) => {
                const status =
                  k.rataRata === null ? null : statusKategori(Math.round(k.rataRata));
                return (
                  <TableRow key={k.kategori}>
                    <TableHead scope="row" className="font-semibold">
                      {k.label}
                    </TableHead>
                    <TableCell>
                      {k.rataRata === null || status === null ? (
                        <span className="text-muted-foreground">Belum ada skor</span>
                      ) : (
                        <div className="flex items-center gap-3">
                          <div
                            aria-hidden="true"
                            className="h-2.5 w-32 overflow-hidden rounded-full border border-input bg-muted"
                          >
                            <div
                              className={`h-full ${WARNA_BAR[status]}`}
                              style={{ width: `${k.rataRata}%` }}
                            />
                          </div>
                          <span className="font-semibold">
                            {formatRata.format(k.rataRata)} / 100
                          </span>
                        </div>
                      )}
                    </TableCell>
                    <TableCell>dari {k.jumlahAudit} audit</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </table>
        </div>
      </section>

      <section aria-labelledby="judul-kritis" className="mt-12">
        <h2 id="judul-kritis" className="text-2xl font-bold">
          Butir kritis paling sering tidak terpenuhi
        </h2>
        {data.kritisGagal.length === 0 ? (
          <p className="mt-3">
            Belum ada butir kritis yang tidak terpenuhi pada audit selesai.
          </p>
        ) : (
          <>
            <ol className="mt-4 flex flex-col gap-3">
              {data.kritisGagal.map((k) => (
                <li
                  key={k.kode}
                  className="rounded-xl border border-border bg-card px-5 py-4"
                >
                  <span className="font-semibold">{k.kode}</span> {k.teks} —{" "}
                  <strong>
                    {k.gagal} dari {k.dinilai} fasilitas
                  </strong>
                </li>
              ))}
            </ol>
            <p className="mt-2 text-sm text-muted-foreground">
              Angka kedua adalah jumlah fasilitas yang butir itu dinilai (Ya atau
              Tidak) pada audit selesai; butir yang tidak berlaku tidak dihitung.
            </p>
          </>
        )}
      </section>

      <section aria-labelledby="judul-semua" className="mt-12">
        <h2 id="judul-semua" className="text-2xl font-bold">
          Semua fasilitas
        </h2>
        <p className="mt-2 text-muted-foreground">
          Diurutkan dari skor terendah; fasilitas yang belum diaudit di bagian
          bawah.
        </p>
        <div
          role="region"
          aria-label="Tabel semua fasilitas, dapat digulir mendatar"
          tabIndex={0}
          className={KELAS_REGION}
        >
          <table className="w-full min-w-[52rem] caption-bottom text-base">
            <caption className="mt-2 text-left text-sm text-muted-foreground">
              {data.fasilitas.length} fasilitas, dengan status, skor, tanggal
              audit, dan sumber datanya.
            </caption>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Nama</TableHead>
                <TableHead scope="col">Jenis</TableHead>
                <TableHead scope="col">Status</TableHead>
                <TableHead scope="col">Skor</TableHead>
                <TableHead scope="col">Tanggal audit</TableHead>
                <TableHead scope="col">Sumber</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {urutan.map((f) => (
                <TableRow key={f.id}>
                  <TableHead scope="row" className="whitespace-normal">
                    <Link
                      href={`/fasilitas/${f.id}`}
                      className={`inline-flex min-h-11 items-center ${KELAS_TAUTAN}`}
                    >
                      {f.nama}
                    </Link>
                  </TableHead>
                  <TableCell>{f.jenis}</TableCell>
                  <TableCell>
                    <StatusBadge status={f.status} />
                  </TableCell>
                  <TableCell>
                    {f.skor === null ? (
                      <span className="text-muted-foreground">Belum ada skor</span>
                    ) : (
                      <span className="font-semibold">{f.skor} / 100</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {f.tanggalAudit ? (
                      <time dateTime={f.tanggalAudit}>
                        {formatTanggal.format(new Date(f.tanggalAudit))}
                      </time>
                    ) : (
                      <span className="text-muted-foreground">Belum ada</span>
                    )}
                  </TableCell>
                  <TableCell>{LABEL_SUMBER[f.sumberStatus]}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </table>
        </div>
      </section>
    </div>
  );
}
