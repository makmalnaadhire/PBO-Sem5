"use client";

import { useActionState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { masuk } from "@/app/masuk/aksi";
import { Button } from "@/components/ui/button";
import { KELAS_ISIAN, KELAS_LABEL, KELAS_PESAN_GALAT, KELAS_TAUTAN_TEKS } from "@/lib/kelas-form";

/** Form masuk; `ke` dibaca dari URL di peramban supaya halaman tetap prerender. */
export function FormMasukDariUrl() {
  const ke = useSearchParams().get("ke");
  return <FormMasuk ke={ke} />;
}

export function FormMasuk({ ke }: { ke: string | null }) {
  const [hasil, kirim, sedangMasuk] = useActionState(masuk, null);

  return (
    <form action={kirim} noValidate className="mt-6 flex flex-col gap-6">
      <div aria-live="assertive">
        {hasil && <p className={KELAS_PESAN_GALAT}>{hasil.pesan}</p>}
      </div>

      {ke && <input type="hidden" name="ke" value={ke} />}

      <div className="flex flex-col gap-2">
        <label htmlFor="masuk-email" className={KELAS_LABEL}>
          Email
        </label>
        <input
          id="masuk-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={hasil?.email}
          className={KELAS_ISIAN}
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="masuk-sandi" className={KELAS_LABEL}>
          Kata sandi
        </label>
        <input
          id="masuk-sandi"
          name="sandi"
          type="password"
          autoComplete="current-password"
          required
          className={KELAS_ISIAN}
        />
      </div>

      <Button type="submit" disabled={sedangMasuk} className="min-h-11 w-fit text-base">
        {sedangMasuk ? "Memeriksa…" : "Masuk"}
      </Button>

      <p>
        Belum punya akun?{" "}
        <Link href="/daftar" className={KELAS_TAUTAN_TEKS}>
          Daftar
        </Link>
      </p>
    </form>
  );
}
