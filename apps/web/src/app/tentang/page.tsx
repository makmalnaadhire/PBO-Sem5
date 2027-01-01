import type { Metadata } from "next";
import Link from "next/link";
import { InfoHeading, InfoPage } from "@/components/info-page";
import { Reveal } from "@/components/reveal";

export const metadata: Metadata = {
  title: "Tentang",
  description:
    "Alasan EduTrax dibuat, siapa yang terlibat, dan batas dari skor yang ditampilkan.",
};

const ROLES = [
  {
    name: "Warga",
    task: "Melaporkan kendala dengan foto, mendukung laporan orang lain, dan memantau laporannya sendiri.",
  },
  {
    name: "Auditor",
    task: "Memeriksa bukti laporan, mengukur lokasi dalam empat tahap, lalu mengonfirmasi penerbitan skor.",
  },
  {
    name: "Monitor",
    task: "Menyetujui atau meminta revisi jika auditor berasal dari institusi yang diaudit.",
  },
  {
    name: "Admin",
    task: "Memverifikasi auditor, menugaskan audit, dan mengarsipkan laporan yang bermasalah.",
  },
];

const PRINCIPLES = [
  {
    title: "Identitas pelapor tidak ditampilkan",
    body: "Halaman publik hanya memuat isi laporan, lokasi, status, dan jumlah dukungan. Foto bukti juga tidak dibuka untuk umum.",
  },
  {
    title: "Skor tidak terbit sendiri",
    body: "Selalu ada orang yang mengonfirmasi sebelum skor tampil di direktori.",
  },
  {
    title: "Dukungan tidak menaikkan skor",
    body: "Jumlah dukungan hanya menentukan laporan mana yang ditangani lebih dulu.",
  },
  {
    title: "Skor yang sudah terbit tidak berubah",
    body: "Perubahan bobot hanya berlaku untuk audit berikutnya. Setiap skor mencantumkan versi template yang dipakai.",
  },
];

export default function TentangPage() {
  return (
    <InfoPage
      scene
      title="Tempat umum harus bisa dipakai semua orang"
      lead="EduTrax mencatat kendala akses di institusi dan fasilitas publik Kota Balikpapan, lalu mengubah hasil pengukuran di lapangan menjadi skor yang bisa dibaca siapa saja."
    >
      <Reveal
        as="section"
        aria-labelledby="alasan"
        className="grid gap-x-12 gap-y-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]"
      >
        <InfoHeading id="alasan">Mengapa EduTrax dibuat</InfoHeading>
        <div className="max-w-[65ch] space-y-4 text-[1.0625rem] leading-8">
          <p>
            Satu anak tangga di pintu masuk sudah cukup untuk menghentikan
            pengguna kursi roda. Kendala seperti ini sering baru diketahui
            setelah orangnya sampai di lokasi.
          </p>
          <p>
            Lewat EduTrax, kondisi suatu tempat bisa dicek sebelum berangkat. Warga
            yang menemukan kendala juga bisa melaporkannya, dan laporan itu
            menjadi dasar audit.
          </p>
        </div>
      </Reveal>

      <section aria-labelledby="peran">
        <InfoHeading id="peran">Siapa yang terlibat</InfoHeading>
        <dl className="mt-6 border-t-2 border-text">
          {ROLES.map((role) => (
            <Reveal
              key={role.name}
              className="grid gap-x-12 gap-y-1 border-b border-line py-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]"
            >
              <dt className="text-xl font-bold">{role.name}</dt>
              <dd className="max-w-[65ch] leading-7 text-muted">{role.task}</dd>
            </Reveal>
          ))}
        </dl>
      </section>

      <section aria-labelledby="prinsip">
        <InfoHeading id="prinsip">Aturan yang kami pegang</InfoHeading>
        <div className="mt-6 grid gap-x-12 gap-y-8 sm:grid-cols-2">
          {PRINCIPLES.map((item) => (
            <Reveal key={item.title}>
              <h3 className="text-lg font-bold">{item.title}</h3>
              <p className="mt-2 max-w-[55ch] leading-7 text-muted">
                {item.body}
              </p>
            </Reveal>
          ))}
        </div>
      </section>

      <Reveal
        as="section"
        aria-labelledby="batas"
        className="surface-panel p-5 sm:p-7"
      >
        <InfoHeading id="batas">Yang perlu diketahui</InfoHeading>
        <p className="mt-3 max-w-[70ch] leading-7">
          EduTrax adalah proyek kuliah Sistem Informasi. Skornya adalah hasil
          audit di dalam EduTrax, bukan sertifikat atau penilaian resmi
          pemerintah.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/cara-kerja" className="btn-primary">
            Lihat cara skor dihitung
          </Link>
          <Link href="/" className="btn-secondary">
            Buka direktori
          </Link>
        </div>
      </Reveal>
    </InfoPage>
  );
}
