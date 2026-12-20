import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { FormAudit } from "@/components/form-audit";
import { MulaiAudit } from "@/components/mulai-audit";
import { bacaDrafAudit } from "@/lib/audit";
import { wajibPeran } from "@/lib/auth";
import { PERAN_AUDIT } from "@/lib/peran";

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
  // Hanya membaca, pada tiap permintaan. Draf dibuat lewat tombol
  // "Mulai audit" (server action mulaiAudit), tidak pernah saat render.
  await connection();
  const { id } = await params;
  // Belum masuk → /masuk?ke=...; peran publik → 404.
  await wajibPeran(`/audit/${id}`, ...PERAN_AUDIT);
  const halaman = await bacaDrafAudit(id);
  if (!halaman) notFound();

  const { fasilitas, draf } = halaman;

  if (!draf) {
    return (
      <section aria-labelledby="judul-mulai">
        <h1 id="judul-mulai" className="text-2xl font-extrabold">
          Belum ada audit berjalan untuk {fasilitas.nama}
        </h1>
        <p className="mt-2">
          Tombol di bawah membuat draf audit baru dengan semua butir
          pemeriksaan masih kosong. Draf tersimpan setiap kali Anda berpindah
          kategori atau memilih Simpan draf.
        </p>
        <MulaiAudit fasilitasId={fasilitas.id} />
      </section>
    );
  }

  return (
    <FormAudit
      key={draf.auditId}
      auditId={draf.auditId}
      namaFasilitas={fasilitas.nama}
      butir={draf.butir}
      diperbaruiPada={draf.diperbaruiPada}
    />
  );
}
