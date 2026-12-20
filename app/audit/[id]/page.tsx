import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { FormAudit } from "@/components/form-audit";
import { bukaDrafAudit } from "@/lib/audit";

export const metadata: Metadata = { title: "Form audit" };

export default function HalamanFormAudit({ params }: PageProps<"/audit/[id]">) {
  return (
    <div className="mx-auto max-w-[40rem] px-4 py-8">
      <Suspense fallback={<p>Memuat form audit…</p>}>
        <IsiFormAudit params={params} />
      </Suspense>
    </div>
  );
}

async function IsiFormAudit({ params }: { params: Promise<{ id: string }> }) {
  // Draf dibaca (dan dibuat bila belum ada) pada tiap permintaan.
  await connection();
  const { id } = await params;
  const draf = await bukaDrafAudit(id);
  if (!draf) notFound();

  return (
    <FormAudit
      key={draf.auditId}
      auditId={draf.auditId}
      namaFasilitas={draf.fasilitas.nama}
      butir={draf.butir}
      diperbaruiPada={draf.diperbaruiPada}
    />
  );
}
