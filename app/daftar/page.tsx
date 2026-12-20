import type { Metadata } from "next";
import { FormDaftar } from "@/components/form-daftar";

export const metadata: Metadata = { title: "Daftar" };

export default function HalamanDaftar() {
  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <h1 className="text-3xl font-extrabold">Daftar akun</h1>
      <p className="mt-2 text-muted-foreground">
        Akun warga untuk mengikuti perkembangan audit. Akun auditor dibuat
        oleh admin.
      </p>
      <FormDaftar />
    </div>
  );
}
