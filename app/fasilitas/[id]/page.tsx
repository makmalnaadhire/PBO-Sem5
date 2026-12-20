import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/status-badge";
import { cariFasilitas, fasilitasContoh } from "@/lib/data/fasilitas-contoh";

export function generateStaticParams() {
  return fasilitasContoh.map((f) => ({ id: f.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/fasilitas/[id]">): Promise<Metadata> {
  const { id } = await params;
  const fasilitas = cariFasilitas(id);
  return { title: fasilitas?.nama ?? "Fasilitas tidak ditemukan" };
}

export default async function HalamanDetailFasilitas({
  params,
}: PageProps<"/fasilitas/[id]">) {
  const { id } = await params;
  const fasilitas = cariFasilitas(id);
  if (!fasilitas) notFound();

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-extrabold">{fasilitas.nama}</h1>
      <StatusBadge
        status={fasilitas.status}
        skor={fasilitas.skor}
        className="mt-4"
      />
    </div>
  );
}
