import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormLaporan } from "@/components/form-laporan";
import { penggunaSaatIni } from "@/lib/auth";
import { KELAS_TAUTAN_TEKS } from "@/lib/kelas-form";
import { daftarFasilitas } from "@/lib/queries";

export const metadata: Metadata = { title: "Laporkan" };

export default function HalamanLaporkan() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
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
