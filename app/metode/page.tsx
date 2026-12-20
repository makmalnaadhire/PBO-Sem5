import type { Metadata } from "next";
import { StatusLegend } from "@/components/status-legend";
import { AMBANG_SKOR, INFO_STATUS } from "@/lib/status";
import { KATEGORI } from "@/lib/types";

export const metadata: Metadata = { title: "Metode audit" };

export default function HalamanMetode() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-extrabold">Metode audit</h1>
      <p className="mt-3 text-lg">
        Halaman ini menjelaskan dasar, butir, dan cara menghitung skor
        aksesibilitas pada EduTrax.
      </p>

      <section aria-labelledby="judul-dasar" className="mt-10">
        <h2 id="judul-dasar" className="text-2xl font-bold">
          Dasar hukum
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-6">
          <li>Undang-Undang Nomor 8 Tahun 2016 tentang Penyandang Disabilitas.</li>
          <li>
            Peraturan Menteri PUPR Nomor 14/PRT/M/2017 tentang Persyaratan
            Kemudahan Bangunan Gedung. Butir checklist mengacu pada peraturan
            ini.
          </li>
        </ul>
      </section>

      <section aria-labelledby="judul-kategori" className="mt-10">
        <h2 id="judul-kategori" className="text-2xl font-bold">
          Kategori penilaian
        </h2>
        <p className="mt-3">
          Butir checklist dikelompokkan ke dalam {KATEGORI.length} kategori:
        </p>
        <ol className="mt-3 list-decimal space-y-1 pl-6">
          {KATEGORI.map((k) => (
            <li key={k.id}>{k.label}</li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="judul-skor" className="mt-10">
        <h2 id="judul-skor" className="text-2xl font-bold">
          Cara menghitung skor
        </h2>
        <p className="mt-3">
          Rumus: skor kategori = butir memenuhi ÷ (butir memenuhi + butir tidak
          memenuhi) × 100, dibulatkan. Butir yang tidak berlaku tidak dihitung.
        </p>
        <p className="mt-3">
          Skor total memakai rumus yang sama atas seluruh butir yang berlaku
          dari semua kategori.
        </p>
        <ul className="mt-3 list-disc space-y-2 pl-6">
          <li>
            <strong>{INFO_STATUS.aksesibel.label}:</strong> skor{" "}
            {AMBANG_SKOR.aksesibel} atau lebih.
          </li>
          <li>
            <strong>{INFO_STATUS.sebagian.label}:</strong> skor{" "}
            {AMBANG_SKOR.sebagian} sampai {AMBANG_SKOR.aksesibel - 1}.
          </li>
          <li>
            <strong>{INFO_STATUS.tidak.label}:</strong> skor di bawah{" "}
            {AMBANG_SKOR.sebagian}.
          </li>
        </ul>
        <p className="mt-3">
          <strong>Butir kritis.</strong> Beberapa butir ditandai kritis, misalnya
          adanya jalur masuk tanpa tangga. Bila satu saja butir kritis tidak
          memenuhi syarat, status fasilitas menjadi “{INFO_STATUS.tidak.label}”
          berapa pun skornya.
        </p>
        <StatusLegend className="mt-6" />
      </section>

      <section aria-labelledby="judul-batas" className="mt-10">
        <h2 id="judul-batas" className="text-2xl font-bold">
          Keterbatasan
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-6">
          <li>Data yang tampil saat ini adalah data contoh, belum hasil audit lapangan.</li>
          <li>
            Setiap audit mencerminkan satu kali kunjungan. Kondisi fasilitas
            dapat berubah sesudahnya.
          </li>
          <li>Metode ini belum diuji bersama pengguna disabilitas.</li>
        </ul>
      </section>
    </div>
  );
}
