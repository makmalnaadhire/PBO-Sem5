import type { Metadata } from "next";

export const metadata: Metadata = { title: "Tentang" };

const KELAS_TAUTAN =
  "font-semibold text-primary underline underline-offset-4 hover:text-primary-hover hover:decoration-2";

export default function HalamanTentang() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-extrabold">Tentang EduTrax</h1>

      <section aria-labelledby="judul-latar" className="mt-8">
        <h2 id="judul-latar" className="text-2xl font-bold">
          Latar belakang
        </h2>
        <p className="mt-3">
          Fasilitas publik seperti pelabuhan, taman, kantor layanan, dan rumah
          sakit seharusnya dapat dipakai semua orang, termasuk pengguna kursi
          roda, warga lanjut usia, dan penyandang disabilitas sensorik.
          Informasi tentang seberapa mudah fasilitas di Balikpapan diakses
          masih tersebar dan sulit dibandingkan.
        </p>
        <p className="mt-3">
          EduTrax mengumpulkan hasil audit aksesibilitas fisik ke dalam satu
          peta dan daftar, dengan cara penilaian yang terbuka.
        </p>
      </section>

      <section aria-labelledby="judul-pengembang" className="mt-8">
        <h2 id="judul-pengembang" className="text-2xl font-bold">
          Pengembang
        </h2>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
          <dt className="font-semibold">Nama</dt>
          <dd>[NAMA PENGEMBANG]</dd>
          <dt className="font-semibold">Program studi</dt>
          <dd>[PROGRAM STUDI]</dd>
          <dt className="font-semibold">Kampus</dt>
          <dd>[KAMPUS]</dd>
          <dt className="font-semibold">Tahun</dt>
          <dd>[TAHUN]</dd>
        </dl>
      </section>

      <section aria-labelledby="judul-sumber" className="mt-8">
        <h2 id="judul-sumber" className="text-2xl font-bold">
          Sumber data peta
        </h2>
        <p className="mt-3">
          Data peta ©{" "}
          <a href="https://www.openstreetmap.org/copyright" className={KELAS_TAUTAN}>
            kontributor OpenStreetMap
          </a>
          . Tile peta disediakan oleh{" "}
          <a href="https://openfreemap.org/" className={KELAS_TAUTAN}>
            OpenFreeMap
          </a>
          .
        </p>
      </section>

      <section aria-labelledby="judul-kode" className="mt-8">
        <h2 id="judul-kode" className="text-2xl font-bold">
          Kode sumber
        </h2>
        <p className="mt-3">Repositori: [LINK GITHUB]</p>
      </section>
    </div>
  );
}
