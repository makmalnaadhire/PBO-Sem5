"use client";

import { useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  FacilityFilter,
  saringFasilitas,
  type PilihanJenis,
} from "@/components/facility-filter";
import type { PermintaanPeta } from "@/components/peta-fasilitas";
import { StatusLegend } from "@/components/status-legend";
import type { Fasilitas } from "@/lib/types";

const PetaFasilitas = dynamic(
  () => import("@/components/peta-fasilitas").then((m) => m.PetaFasilitas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[360px] items-center justify-center rounded-xl border border-border bg-muted lg:h-[max(480px,calc(100vh-8rem))]">
        <p className="text-lg font-semibold text-muted-foreground">
          Memuat peta…
        </p>
      </div>
    ),
  },
);

function geraknyaDikurangi() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function BerandaFasilitas({ fasilitas }: { fasilitas: Fasilitas[] }) {
  const [pilihan, setPilihan] = useState<PilihanJenis>("Semua");
  const [terpilihId, setTerpilihId] = useState<string | null>(null);
  const [permintaan, setPermintaan] = useState<PermintaanPeta | null>(null);
  const [pengumuman, setPengumuman] = useState("");

  const kartuRef = useRef(new Map<string, HTMLElement>());
  const petaRef = useRef<HTMLDivElement>(null);

  // Dimemo supaya penanda tidak dibuat ulang (dan fokus tidak hilang) tiap render.
  const terlihat = useMemo(
    () => saringFasilitas(fasilitas, pilihan),
    [fasilitas, pilihan],
  );
  const gulir = (): ScrollBehavior =>
    geraknyaDikurangi() ? "auto" : "smooth";

  function ubahPilihan(p: PilihanJenis) {
    setPilihan(p);
    if (terpilihId && !saringFasilitas(fasilitas, p).some((f) => f.id === terpilihId)) {
      setTerpilihId(null);
    }
  }

  function daftarkanKartu(id: string, elemen: HTMLElement | null) {
    if (elemen) kartuRef.current.set(id, elemen);
    else kartuRef.current.delete(id);
  }

  // Klik penanda: sorot kartu dan gulir ke kartu itu.
  function pilihDariPeta(id: string) {
    setTerpilihId(id);
    const nama = fasilitas.find((f) => f.id === id)?.nama ?? "";
    setPengumuman(`${nama} dipilih. Kartunya disorot di daftar fasilitas.`);
    kartuRef.current
      .get(id)
      ?.scrollIntoView({ behavior: gulir(), block: "nearest" });
  }

  // Tombol "Tampilkan di peta": pindahkan peta ke penanda dan sorot penanda.
  function tampilkanDiPeta(id: string) {
    setTerpilihId(id);
    setPermintaan((lama) => ({ id, nomor: (lama?.nomor ?? 0) + 1 }));
    const nama = fasilitas.find((f) => f.id === id)?.nama ?? "";
    setPengumuman(`Peta menampilkan ${nama}.`);
    petaRef.current?.scrollIntoView({ behavior: gulir(), block: "nearest" });
  }

  return (
    // Urutan DOM: filter dan daftar dulu, lalu peta. Daftar memuat semua
    // informasi peta, jadi pengguna keyboard mencapainya lebih dulu.
    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <section aria-label="Daftar fasilitas" className="lg:order-2">
        <FacilityFilter
          fasilitas={fasilitas}
          pilihan={pilihan}
          onUbahPilihan={ubahPilihan}
          terpilihId={terpilihId}
          onTampilkanDiPeta={tampilkanDiPeta}
          daftarkanKartu={daftarkanKartu}
        />
      </section>

      <div className="flex flex-col gap-4 lg:sticky lg:top-4 lg:order-1 lg:self-start">
        <div ref={petaRef} className="scroll-mt-4">
          <PetaFasilitas
            semua={fasilitas}
            terlihat={terlihat}
            terpilihId={terpilihId}
            permintaan={permintaan}
            onPilih={pilihDariPeta}
          />
        </div>
        <StatusLegend />
      </div>

      <p aria-live="polite" className="sr-only">
        {pengumuman}
      </p>
    </div>
  );
}
