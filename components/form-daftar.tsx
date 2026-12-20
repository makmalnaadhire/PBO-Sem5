"use client";

import { useActionState } from "react";
import Link from "next/link";
import { daftar, type KolomDaftar } from "@/app/daftar/aksi";
import { Button } from "@/components/ui/button";
import {
  KELAS_GALAT_KOLOM,
  KELAS_ISIAN,
  KELAS_LABEL,
  KELAS_PESAN_GALAT,
  KELAS_TAUTAN_TEKS,
} from "@/lib/kelas-form";

type Kolom = {
  nama: KolomDaftar;
  label: string;
  type: "text" | "email" | "password";
  autoComplete: string;
  petunjuk?: string;
};

const KOLOM: Kolom[] = [
  { nama: "nama", label: "Nama", type: "text", autoComplete: "name" },
  { nama: "email", label: "Email", type: "email", autoComplete: "email" },
  {
    nama: "sandi",
    label: "Kata sandi",
    type: "password",
    autoComplete: "new-password",
    petunjuk: "Minimal 8 karakter.",
  },
  {
    nama: "konfirmasi",
    label: "Ulangi kata sandi",
    type: "password",
    autoComplete: "new-password",
  },
];

export function FormDaftar() {
  const [hasil, kirim, sedangMendaftar] = useActionState(daftar, null);

  return (
    <form action={kirim} noValidate className="mt-6 flex flex-col gap-6">
      <div aria-live="assertive">
        {hasil && <p className={KELAS_PESAN_GALAT}>{hasil.pesan}</p>}
      </div>

      {KOLOM.map((k) => {
        const galat = hasil?.galat[k.nama];
        const idPetunjuk = k.petunjuk ? `daftar-${k.nama}-petunjuk` : undefined;
        const idGalat = galat ? `daftar-${k.nama}-galat` : undefined;
        const nilaiAwal =
          k.nama === "nama" || k.nama === "email" ? hasil?.isian[k.nama] : undefined;
        return (
          <div key={k.nama} className="flex flex-col gap-2">
            <label htmlFor={`daftar-${k.nama}`} className={KELAS_LABEL}>
              {k.label}
            </label>
            {k.petunjuk && (
              <p id={idPetunjuk} className="text-muted-foreground">
                {k.petunjuk}
              </p>
            )}
            <input
              // key berganti tiap hasil supaya defaultValue terpasang ulang.
              key={`${k.nama}-${hasil ? JSON.stringify(hasil.isian) : ""}`}
              id={`daftar-${k.nama}`}
              name={k.nama}
              type={k.type}
              autoComplete={k.autoComplete}
              required
              minLength={k.type === "password" ? 8 : undefined}
              defaultValue={nilaiAwal}
              aria-invalid={galat ? true : undefined}
              aria-describedby={[idPetunjuk, idGalat].filter(Boolean).join(" ") || undefined}
              className={KELAS_ISIAN}
            />
            {galat && (
              <p id={idGalat} className={KELAS_GALAT_KOLOM}>
                {galat}
              </p>
            )}
          </div>
        );
      })}

      <Button type="submit" disabled={sedangMendaftar} className="min-h-11 w-fit text-base">
        {sedangMendaftar ? "Membuat akun…" : "Daftar"}
      </Button>

      <p>
        Sudah punya akun?{" "}
        <Link href="/masuk" className={KELAS_TAUTAN_TEKS}>
          Masuk
        </Link>
      </p>
    </form>
  );
}
