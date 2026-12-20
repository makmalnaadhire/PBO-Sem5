import type { Metadata } from "next";
import { Suspense } from "react";
import { FormMasuk, FormMasukDariUrl } from "@/components/form-masuk";

export const metadata: Metadata = { title: "Masuk" };

export default function HalamanMasuk() {
  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <h1 className="text-3xl font-extrabold">Masuk</h1>
      <p className="mt-2 text-muted-foreground">
        Auditor dan admin masuk untuk mengisi form audit.
      </p>

      <Suspense fallback={<FormMasuk ke={null} />}>
        <FormMasukDariUrl />
      </Suspense>
    </div>
  );
}
