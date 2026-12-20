import type { Metadata } from "next";
import { FacilityFilter } from "@/components/facility-filter";
import { StatusLegend } from "@/components/status-legend";
import { fasilitasContoh } from "@/lib/data/fasilitas-contoh";

export const metadata: Metadata = { title: "Peta fasilitas" };

export default function HalamanPeta() {
  return (
    <div className="mx-auto max-w-screen-2xl px-4 py-8">
      <h1 className="text-3xl font-extrabold">Fasilitas di Balikpapan</h1>

      <p className="mt-3 inline-flex rounded-md border border-input bg-muted px-3 py-2 font-semibold text-foreground">
        Data contoh — belum hasil audit lapangan
      </p>

      {/*
        Urutan DOM: daftar dulu, lalu peta. Di layar sempit tampil berurutan
        (daftar di atas peta); di desktop peta dipindah ke kolom kiri.
      */}
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section aria-label="Daftar fasilitas" className="lg:order-2">
          <FacilityFilter fasilitas={fasilitasContoh} />
        </section>

        <div className="flex flex-col gap-4 lg:order-1 lg:sticky lg:top-4 lg:self-start">
          <div
            role="img"
            aria-label="Tempat peta. Peta menyusul pada tahap peta."
            className="flex aspect-[4/3] items-center justify-center rounded-xl border-2 border-dashed border-input bg-muted p-6 text-center"
          >
            <p className="text-lg font-semibold text-muted-foreground">
              Peta menyusul (tahap peta)
            </p>
          </div>
          <StatusLegend />
        </div>
      </div>
    </div>
  );
}
