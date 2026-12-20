import type { Metadata } from "next";
import Link from "next/link";
import { FacilityCard } from "@/components/facility-card";
import { StatusIcon } from "@/components/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { daftarFasilitas } from "@/lib/queries";
import type { StatusAkses } from "@/lib/types";

export const metadata: Metadata = { title: { absolute: "EduTrax Balikpapan" } };

const WARNA_IKON: Partial<Record<StatusAkses, string>> = {
  aksesibel: "text-status-aksesibel",
  belum: "text-status-belum",
};

const LANGKAH = [
  {
    judul: "Audit di lapangan",
    teks: "Auditor memeriksa butir checklist di lokasi: jalur masuk, pintu, toilet, penanda, dan layanan.",
    ikon: (
      <>
        <rect x="5" y="3" width="14" height="18" rx="2" />
        <path d="M9 3h6v3H9zM8.5 12l2 2 4-4.5" />
      </>
    ),
  },
  {
    judul: "Skor per kategori",
    teks: "Setiap kategori diberi skor dari butir yang memenuhi syarat. Butir kritis yang gagal menentukan status.",
    ikon: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  },
  {
    judul: "Tampil di peta",
    teks: "Hasilnya tampil di peta dan daftar fasilitas, lengkap dengan rincian temuan.",
    ikon: (
      <>
        <path d="M12 21s-6.5-6.2-6.5-11.5a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21Z" />
        <circle cx="12" cy="9.5" r="2.5" />
      </>
    ),
  },
];

export default async function HalamanBeranda() {
  const fasilitas = await daftarFasilitas();

  const angka: {
    label: string;
    nilai: number;
    status?: StatusAkses;
  }[] = [
    { label: "Fasilitas terdaftar", nilai: fasilitas.length },
    {
      label: "Punya rincian audit",
      nilai: fasilitas.filter((f) => f.sumberStatus === "audit").length,
    },
    {
      label: "Status dari data contoh",
      nilai: fasilitas.filter((f) => f.sumberStatus === "contoh").length,
    },
    {
      label: "Aksesibel",
      nilai: fasilitas.filter((f) => f.status === "aksesibel").length,
      status: "aksesibel",
    },
    {
      label: "Belum diaudit",
      nilai: fasilitas.filter((f) => f.status === "belum").length,
      status: "belum",
    },
  ];

  const baruDiaudit = fasilitas
    .filter((f) => f.tanggalAudit !== null)
    .sort((a, b) => (b.tanggalAudit ?? "").localeCompare(a.tanggalAudit ?? ""))
    .slice(0, 3);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <section aria-labelledby="judul-beranda" className="max-w-3xl">
        <h1 id="judul-beranda" className="text-4xl font-extrabold text-balance">
          Seberapa mudah fasilitas umum Balikpapan diakses semua orang?
        </h1>
        <p className="mt-4 text-lg">
          EduTrax mencatat hasil audit aksesibilitas fisik fasilitas umum di
          Balikpapan. Penilaian mengacu pada Permen PUPR No. 14/PRT/M/2017.
        </p>
        <p className="mt-4 inline-flex rounded-md border border-input bg-muted px-3 py-2 font-semibold text-foreground">
          Data contoh — belum hasil audit lapangan
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/peta" className={cn(buttonVariants({ size: "lg" }))}>
            Lihat peta
          </Link>
          <Link
            href="/metode"
            className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
          >
            Cara kami menilai
          </Link>
        </div>
      </section>

      <section aria-labelledby="judul-angka" className="mt-12">
        <h2 id="judul-angka" className="text-2xl font-bold">
          Angka ringkas
        </h2>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {angka.map(({ label, nilai, status }) => (
            <li
              key={label}
              className="flex flex-col gap-1 rounded-xl border border-border bg-card p-5"
            >
              <span className="text-4xl font-extrabold">{nilai}</span>
              <span className="inline-flex items-center gap-2 font-semibold">
                {status && (
                  <StatusIcon
                    status={status}
                    className={`size-5 ${WARNA_IKON[status] ?? ""}`}
                  />
                )}
                {label}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="judul-cara-kerja" className="mt-12">
        <h2 id="judul-cara-kerja" className="text-2xl font-bold">
          Cara kerja
        </h2>
        <ol className="mt-4 grid gap-4 md:grid-cols-3">
          {LANGKAH.map(({ judul, teks, ikon }, i) => (
            <li
              key={judul}
              className="flex flex-col gap-2 rounded-xl border border-border bg-card p-5"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                focusable="false"
                className="size-8 text-primary"
              >
                {ikon}
              </svg>
              <h3 className="text-lg font-bold">
                <span className="text-muted-foreground">{i + 1}. </span>
                {judul}
              </h3>
              <p>{teks}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="judul-baru" className="mt-12">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <h2 id="judul-baru" className="text-2xl font-bold">
            Baru diaudit
          </h2>
          <Link
            href="/peta"
            className="inline-flex min-h-11 items-center rounded-md font-semibold text-primary underline underline-offset-4 hover:text-primary-hover hover:decoration-2"
          >
            Lihat semua di peta
          </Link>
        </div>
        <ul className="mt-4 grid gap-4 md:grid-cols-3">
          {baruDiaudit.map((f) => (
            <li key={f.id} className="flex">
              <FacilityCard fasilitas={f} tingkatJudul="h3" />
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="judul-ajakan"
        className="mt-12 flex flex-col items-start gap-3 rounded-xl border border-border bg-card p-6"
      >
        <h2 id="judul-ajakan" className="text-2xl font-bold">
          Menemukan data yang tidak sesuai?
        </h2>
        <p>
          Beri tahu kami bila ada fasilitas yang berubah, datanya salah, atau
          belum terdaftar.
        </p>
        <Link
          href="/laporkan"
          className={cn(buttonVariants({ variant: "outline", className: "text-base" }))}
        >
          Laporkan
        </Link>
      </section>
    </div>
  );
}
