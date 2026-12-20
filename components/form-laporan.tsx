"use client";

import { useActionState, useState } from "react";
import { kirimLaporan } from "@/app/laporkan/aksi";
import { Button } from "@/components/ui/button";
import {
  FASILITAS_LAINNYA,
  JENIS_LAPORAN,
  URAIAN_MAKS,
  URAIAN_MIN,
  type KolomLaporan,
} from "@/lib/jenis-laporan";
import {
  KELAS_GALAT_KOLOM,
  KELAS_ISIAN,
  KELAS_LABEL,
  KELAS_PESAN_GALAT,
} from "@/lib/kelas-form";
import { KATEGORI } from "@/lib/types";

const KELAS_PESAN_BERHASIL =
  "rounded-md border border-status-aksesibel bg-status-aksesibel-bg px-4 py-3 font-semibold text-status-aksesibel";

type OpsiFasilitas = { id: string; nama: string };

export function FormLaporan({ fasilitas }: { fasilitas: OpsiFasilitas[] }) {
  const [hasil, kirim, sedangKirim] = useActionState(kirimLaporan, null);

  const galat = hasil?.galat ?? {};
  const isian = hasil?.isian;
  const idGalat = (k: KolomLaporan) => (galat[k] ? `laporan-${k}-galat` : undefined);
  const salah = (k: KolomLaporan) => (galat[k] ? true : undefined);

  return (
    <form action={kirim} noValidate className="mt-6 flex flex-col gap-6">
      <div aria-live="assertive">
        {hasil && !hasil.ok && <p className={KELAS_PESAN_GALAT}>{hasil.pesan}</p>}
        {hasil?.ok && <p className={KELAS_PESAN_BERHASIL}>{hasil.pesan}</p>}
      </div>

      {/* key berganti tiap hasil: isian terpasang ulang dari hasil server
          (diisi ulang saat galat, kosong saat sukses). */}
      <div
        key={hasil ? JSON.stringify(hasil.isian) + String(hasil.ok) + hasil.pesan : "awal"}
        className="flex flex-col gap-6"
      >
        <div className="flex flex-col gap-2">
          <label htmlFor="laporan-fasilitas" className={KELAS_LABEL}>
            Fasilitas
          </label>
          <select
            id="laporan-fasilitas"
            name="fasilitas"
            required
            defaultValue={isian?.fasilitas ?? ""}
            aria-invalid={salah("fasilitas")}
            aria-describedby={idGalat("fasilitas")}
            className={KELAS_ISIAN}
          >
            <option value="">Pilih fasilitas</option>
            {fasilitas.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nama}
              </option>
            ))}
            <option value={FASILITAS_LAINNYA}>Fasilitas tidak ada di daftar</option>
          </select>
          {galat.fasilitas && (
            <p id="laporan-fasilitas-galat" className={KELAS_GALAT_KOLOM}>
              {galat.fasilitas}
            </p>
          )}
        </div>

        <fieldset
          role="radiogroup"
          className="flex flex-col gap-2"
          aria-invalid={salah("jenis")}
          aria-describedby={idGalat("jenis")}
        >
          <legend className={`mb-2 ${KELAS_LABEL}`}>Jenis laporan</legend>
          {JENIS_LAPORAN.map(({ value, label }) => (
            <label
              key={value}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-input bg-card px-3"
            >
              <input
                type="radio"
                name="jenis"
                value={value}
                defaultChecked={isian?.jenis === value}
                className="size-5 accent-primary"
              />
              {label}
            </label>
          ))}
          {galat.jenis && (
            <p id="laporan-jenis-galat" className={KELAS_GALAT_KOLOM}>
              {galat.jenis}
            </p>
          )}
        </fieldset>

        <div className="flex flex-col gap-2">
          <label htmlFor="laporan-kategori" className={KELAS_LABEL}>
            Kategori terkait (opsional)
          </label>
          <select
            id="laporan-kategori"
            name="kategori"
            defaultValue={isian?.kategori ?? ""}
            aria-invalid={salah("kategori")}
            aria-describedby={idGalat("kategori")}
            className={KELAS_ISIAN}
          >
            <option value="">Tidak ada kategori tertentu</option>
            {KATEGORI.map((k) => (
              <option key={k.id} value={k.id}>
                {k.label}
              </option>
            ))}
          </select>
          {galat.kategori && (
            <p id="laporan-kategori-galat" className={KELAS_GALAT_KOLOM}>
              {galat.kategori}
            </p>
          )}
        </div>

        <IsianUraian awal={isian?.uraian ?? ""} galat={galat.uraian} />
      </div>

      <Button type="submit" disabled={sedangKirim} className="min-h-11 w-fit text-base">
        {sedangKirim ? "Mengirim…" : "Kirim laporan"}
      </Button>
    </form>
  );
}

function IsianUraian({ awal, galat }: { awal: string; galat: string | undefined }) {
  const [nilai, setNilai] = useState(awal);
  const panjang = nilai.trim().length;
  const kurang = panjang < URAIAN_MIN;
  const lebih = panjang > URAIAN_MAKS;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="laporan-uraian" className={KELAS_LABEL}>
        Uraian
      </label>
      <p id="laporan-uraian-petunjuk" className="text-muted-foreground">
        Tulis {URAIAN_MIN}–{URAIAN_MAKS} karakter. Teks ditampilkan apa adanya.
      </p>
      <textarea
        id="laporan-uraian"
        name="uraian"
        rows={5}
        required
        value={nilai}
        onChange={(e) => setNilai(e.target.value)}
        aria-invalid={galat ? true : undefined}
        aria-describedby={[
          "laporan-uraian-petunjuk",
          "laporan-uraian-hitung",
          galat ? "laporan-uraian-galat" : null,
        ]
          .filter(Boolean)
          .join(" ")}
        className={KELAS_ISIAN}
      />
      <p id="laporan-uraian-hitung" className="font-semibold">
        {panjang} dari {URAIAN_MAKS} karakter
        {kurang && ` (kurang ${URAIAN_MIN - panjang} lagi untuk batas minimum)`}
        {lebih && ` (kelebihan ${panjang - URAIAN_MAKS} karakter)`}
      </p>
      {galat && (
        <p id="laporan-uraian-galat" className={KELAS_GALAT_KOLOM}>
          {galat}
        </p>
      )}
    </div>
  );
}
