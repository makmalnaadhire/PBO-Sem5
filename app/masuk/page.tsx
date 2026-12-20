import type { Metadata } from "next";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Masuk auditor" };

const KELAS_ISIAN =
  "min-h-11 w-full rounded-lg border border-input bg-card px-3 py-2 text-base text-foreground";

export default function HalamanMasuk() {
  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <h1 className="text-3xl font-extrabold">Masuk auditor</h1>

      <p
        id="pemberitahuan-masuk"
        className="mt-6 rounded-md border border-input bg-muted px-4 py-3 font-semibold text-foreground"
      >
        Login auditor belum aktif. Sementara, form audit dapat dibuka dari
        halaman detail fasilitas (mode demo).
      </p>

      <form
        aria-describedby="pemberitahuan-masuk"
        className="mt-6 flex flex-col gap-6"
      >
        <div className="flex flex-col gap-2">
          <label htmlFor="masuk-email" className="font-semibold">
            Email
          </label>
          <input
            id="masuk-email"
            name="email"
            type="email"
            autoComplete="username"
            className={KELAS_ISIAN}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="masuk-sandi" className="font-semibold">
            Kata sandi
          </label>
          <input
            id="masuk-sandi"
            name="sandi"
            type="password"
            autoComplete="current-password"
            className={KELAS_ISIAN}
          />
        </div>

        <Button type="submit" disabled className="w-fit text-base">
          Masuk
        </Button>
      </form>
    </div>
  );
}
