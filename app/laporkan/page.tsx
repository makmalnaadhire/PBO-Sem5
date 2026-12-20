import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormLaporan } from "@/components/form-laporan";
import { penggunaSaatIni } from "@/lib/auth";
import { KELAS_TAUTAN_TEKS } from "@/lib/kelas-form";
import { daftarFasilitas } from "@/lib/queries";

export const metadata: Metadata = { title: "Laporkan" };

const LANGKAH = [
  {
    judul: "Anda kirim laporan",
    isi: "Pilih fasilitas, jenis laporan, lalu tulis uraiannya. Anda perlu masuk dengan akun.",
  },
  {
    judul: "Auditor meninjau",
    isi: "Auditor memeriksa laporan. Laporan bisa diterima atau ditolak.",
  },
  {
    judul: "Yang diterima tampil di halaman fasilitas",
    isi: "Laporan yang diterima muncul di bagian Laporan warga pada halaman fasilitas, tanpa nama Anda.",
  },
] as const;

export default function HalamanLaporkan() {
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 lg:grid-cols-[minmax(0,42rem)_minmax(0,1fr)] lg:items-start">
      <div>
      <h1 className="text-3xl font-extrabold">Laporkan perubahan data</h1>
      <p className="mt-3 text-lg">
        Laporan membantu kami memperbaiki data: misalnya fasilitas yang sudah
        dibangun ulang, temuan yang tidak sesuai kenyataan, atau fasilitas
        yang belum ada di daftar. Laporan diperiksa auditor. Laporan tidak
        mengubah skor atau status fasilitas.
      </p>

      {/* Hanya bagian ini yang membaca cookie sesi, jadi hanya ia yang
          dirender per permintaan; judul dan teks di atas tetap prerender.
          Fallback berupa teks (bukan form) supaya form tidak pernah
          muncul sebentar bagi pengunjung yang belum masuk. */}
      <Suspense fallback={<p className="mt-6">Memeriksa status masuk…</p>}>
        <BagianForm />
      </Suspense>
      </div>

      {/* Di mobile jatuh di bawah form (urutan DOM); di desktop kolom kanan. */}
      <aside
        aria-labelledby="judul-proses"
        className="rounded-xl border border-border bg-card p-5 lg:sticky lg:top-6"
      >
        <h2 id="judul-proses" className="text-xl font-bold">
          Bagaimana laporan diproses
        </h2>
        <ol className="mt-4 flex flex-col gap-4">
          {LANGKAH.map((l, i) => (
            <li key={l.judul} className="flex gap-3">
              <span
                aria-hidden="true"
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground"
              >
                {i + 1}
              </span>
              <div>
                <p className="font-semibold">{l.judul}</p>
                <p className="text-muted-foreground">{l.isi}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-5 rounded-md border border-input bg-muted px-3 py-2 font-semibold">
          Laporan warga tidak mengubah skor atau status fasilitas.
        </p>
      </aside>
    </div>
  );
}

async function BagianForm() {
  const pengguna = await penggunaSaatIni();

  if (!pengguna) {
    return (
      <section aria-labelledby="judul-perlu-masuk" className="mt-6 rounded-xl border border-border bg-card p-5">
        <h2 id="judul-perlu-masuk" className="sr-only">
          Perlu akun
        </h2>
        <p className="text-lg font-semibold">Masuk atau daftar untuk mengirim laporan</p>
        <p className="mt-3 flex flex-wrap gap-x-6">
          <Link href="/masuk?ke=/laporkan" className={KELAS_TAUTAN_TEKS}>
            Masuk
          </Link>
          <Link href="/daftar" className={KELAS_TAUTAN_TEKS}>
            Daftar
          </Link>
        </p>
      </section>
    );
  }

  const fasilitas = (await daftarFasilitas()).map((f) => ({ id: f.id, nama: f.nama }));
  return <FormLaporan fasilitas={fasilitas} />;
}
