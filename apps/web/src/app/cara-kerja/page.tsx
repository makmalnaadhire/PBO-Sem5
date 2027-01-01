import type { Metadata } from "next";
import Link from "next/link";
import { InfoHeading, InfoPage } from "@/components/info-page";
import { Reveal } from "@/components/reveal";
import { ScoreExample } from "@/components/score-example";
import { StageTape } from "@/components/stage-tape";
import { AUDIT_STAGES } from "@/lib/audit-guide";
import { SCORE_CATEGORIES } from "@/lib/score";

export const metadata: Metadata = {
  title: "Cara kerja",
  description:
    "Perjalanan laporan warga sampai menjadi skor, indikator yang diukur, dan cara skor aksesibilitas dihitung.",
};

const STEPS = [
  {
    title: "Warga melapor",
    body: "Pilih institusi, jelaskan kendala dan lokasinya, lalu lampirkan 1 sampai 5 foto.",
  },
  {
    title: "Admin menugaskan auditor",
    body: "Laporan dengan dukungan terbanyak ditangani lebih dulu. Jika jumlahnya sama, yang paling lama menunggu didahulukan.",
  },
  {
    title: "Auditor memeriksa bukti",
    body: "Laporan yang tidak valid ditolak, dan alasannya disampaikan ke pelapor.",
  },
  {
    title: "Lokasi diaudit dalam empat tahap",
    body: "Setiap indikator diberi nilai 0 sampai 100 beserta temuannya.",
  },
  {
    title: "Skor diterbitkan",
    body: "Auditor mengonfirmasi penerbitan. Jika ia berasal dari institusi yang diaudit, monitor dari luar harus menyetujui dulu.",
  },
];

export default function CaraKerjaPage() {
  return (
    <InfoPage
      title="Dari laporan warga menjadi skor"
      lead="Skor EduTrax berasal dari sembilan hal yang diukur langsung di lokasi. Pintu masuk berbobot paling besar, karena fasilitas di dalam tidak berguna kalau orang tidak bisa masuk."
      heroExtra={<StageTape />}
    >
      <section aria-labelledby="alur">
        <InfoHeading id="alur">Perjalanan satu laporan</InfoHeading>
        <ol className="mt-7 max-w-[760px]">
          {STEPS.map((step, index) => (
            <li key={step.title}>
              <Reveal
                className={`relative grid grid-cols-[44px_minmax(0,1fr)] gap-4 ${
                  index === STEPS.length - 1 ? "" : "pb-9"
                }`}
              >
                {index < STEPS.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="timeline-line absolute top-11 bottom-0 left-[21px] w-0.5 bg-primary"
                  />
                )}
                <span
                  aria-hidden="true"
                  className="grid h-11 w-11 place-items-center rounded-full border-2 border-primary text-lg font-extrabold text-primary tabular-nums"
                >
                  {index + 1}
                </span>
                <div className="min-w-0 pt-1.5">
                  <h3 className="text-xl leading-snug font-bold">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 max-w-[60ch] leading-7 text-muted">
                    {step.body}
                  </p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="contoh">
        <InfoHeading id="contoh">Coba sendiri: pengaruh satu ramp</InfoHeading>
        <p className="mt-2 max-w-[70ch] leading-7 text-muted">
          Skor adalah rata-rata berbobot dari semua indikator. Ramp dan pintu
          masuk utama adalah syarat kritis: jika salah satunya bernilai di bawah
          30, skor akhir paling tinggi 49.
        </p>
        <Reveal className="mt-6">
          <ScoreExample />
        </Reveal>
        <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
          {SCORE_CATEGORIES.map((category) => (
            <div key={category.key} className="border-t-2 border-text pt-2">
              <dt className="font-bold">{category.label}</dt>
              <dd className="text-muted tabular-nums">{category.range}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="indikator">
        <InfoHeading id="indikator">Yang diukur di lapangan</InfoHeading>
        <p className="mt-2 max-w-[70ch] leading-7 text-muted">
          Ukurannya mengacu pada Permen PUPR 14/PRT/M/2017. Pembagian bobot
          dibuat oleh EduTrax, bukan dari peraturan itu. Admin bisa memperbarui
          bobot untuk audit berikutnya, jadi versi yang dipakai selalu
          dicantumkan di halaman institusi.
        </p>
        <div className="mt-6 border-t-2 border-text">
          {AUDIT_STAGES.map((stage) => (
            <Reveal
              key={stage.stage}
              className="grid gap-x-12 gap-y-4 border-b border-line py-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"
            >
              <h3 className="text-xl font-bold">
                Tahap {stage.stage}: {stage.zone}
              </h3>
              <dl className="space-y-4">
                {stage.indicators.map((item) => (
                  <div
                    key={item.name}
                    className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-6"
                  >
                    <dt className="font-bold">
                      {item.name}
                      {item.critical && (
                        <span className="ml-2 inline-block rounded-md bg-score px-2 py-0.5 text-sm text-on-score">
                          Syarat kritis
                        </span>
                      )}
                    </dt>
                    <dd className="text-muted tabular-nums">
                      Bobot {item.weight}
                    </dd>
                    <dd className="col-span-2 mt-1 max-w-[65ch] leading-7 text-muted">
                      {item.check}
                    </dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/" className="btn-primary">
            Lihat skor institusi
          </Link>
          <Link href="/lapor" className="btn-secondary">
            Laporkan kendala
          </Link>
        </div>
      </section>
    </InfoPage>
  );
}
