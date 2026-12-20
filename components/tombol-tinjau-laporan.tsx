"use client";

import { useState, useTransition } from "react";
import { terimaLaporan, tolakLaporan } from "@/app/laporan-masuk/aksi";
import { Button } from "@/components/ui/button";
import { KELAS_PESAN_GALAT } from "@/lib/kelas-form";

/**
 * Tombol Terima dan Tolak untuk satu laporan. Nama tombol menyebut
 * fasilitasnya supaya pembaca layar tahu tombol mana yang dipencet.
 */
export function TombolTinjauLaporan({
  id,
  namaFasilitas,
}: {
  id: string;
  namaFasilitas: string;
}) {
  const [sibuk, mulai] = useTransition();
  const [galat, setGalat] = useState<string | null>(null);

  function tinjau(aksi: typeof terimaLaporan) {
    setGalat(null);
    mulai(async () => {
      const hasil = await aksi(id);
      if (!hasil.ok) setGalat(hasil.pesan);
    });
  }

  return (
    <div className="mt-3 flex flex-col gap-2">
      <div aria-live="assertive">
        {galat && <p className={KELAS_PESAN_GALAT}>{galat}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          disabled={sibuk}
          onClick={() => tinjau(terimaLaporan)}
          className="min-h-11 text-base"
        >
          Terima<span className="sr-only"> laporan untuk {namaFasilitas}</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={sibuk}
          onClick={() => tinjau(tolakLaporan)}
          className="min-h-11 text-base"
        >
          Tolak<span className="sr-only"> laporan untuk {namaFasilitas}</span>
        </Button>
      </div>
    </div>
  );
}
