"use client";

import { FacilityCard } from "@/components/facility-card";
import { Button } from "@/components/ui/button";
import {
  JENIS_FASILITAS,
  type Fasilitas,
  type JenisFasilitas,
} from "@/lib/types";

export type PilihanJenis = "Semua" | JenisFasilitas;

const PILIHAN: PilihanJenis[] = ["Semua", ...JENIS_FASILITAS];

export function saringFasilitas(
  fasilitas: Fasilitas[],
  pilihan: PilihanJenis,
): Fasilitas[] {
  return pilihan === "Semua"
    ? fasilitas
    : fasilitas.filter((f) => f.jenis === pilihan);
}

function IkonCentang() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable={false}
      className="size-4"
    >
      <path d="M3.5 8.5 6.5 11.5 12.5 5" />
    </svg>
  );
}

/** Filter jenis + daftar kartu. State dikelola komponen induk. */
export function FacilityFilter({
  fasilitas,
  pilihan,
  onUbahPilihan,
  terpilihId,
  onTampilkanDiPeta,
  daftarkanKartu,
}: {
  fasilitas: Fasilitas[];
  pilihan: PilihanJenis;
  onUbahPilihan: (p: PilihanJenis) => void;
  terpilihId?: string | null;
  onTampilkanDiPeta?: (id: string) => void;
  daftarkanKartu?: (id: string, elemen: HTMLElement | null) => void;
}) {
  const hasil = saringFasilitas(fasilitas, pilihan);

  return (
    <div className="flex flex-col gap-4">
      <div
        role="group"
        aria-labelledby="label-filter-jenis"
        className="flex flex-col gap-2"
      >
        <p id="label-filter-jenis" className="font-semibold">
          Saring menurut jenis
        </p>
        <div className="flex flex-wrap gap-2">
          {PILIHAN.map((p) => {
            const aktif = pilihan === p;
            return (
              <Button
                key={p}
                type="button"
                variant={aktif ? "default" : "outline"}
                aria-pressed={aktif}
                onClick={() => onUbahPilihan(p)}
                className="text-base"
              >
                {aktif && <IkonCentang />}
                {p}
              </Button>
            );
          })}
        </div>
      </div>

      <p aria-live="polite" className="text-muted-foreground">
        Menampilkan {hasil.length} dari {fasilitas.length} fasilitas
        {pilihan === "Semua" ? "" : ` (${pilihan})`}.
      </p>

      {hasil.length > 0 ? (
        <ul className="grid gap-4">
          {hasil.map((f) => (
            <li
              key={f.id}
              ref={(el) => {
                daftarkanKartu?.(f.id, el);
                return () => daftarkanKartu?.(f.id, null);
              }}
              className="flex scroll-mt-4"
            >
              <FacilityCard
                fasilitas={f}
                terpilih={f.id === terpilihId}
                onTampilkanDiPeta={
                  onTampilkanDiPeta ? () => onTampilkanDiPeta(f.id) : undefined
                }
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border border-border bg-card p-5">
          Belum ada fasilitas untuk jenis ini.
        </p>
      )}
    </div>
  );
}
