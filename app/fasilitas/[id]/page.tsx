import type { Metadata } from "next";

export const metadata: Metadata = { title: "Detail fasilitas" };

export default function HalamanDetailFasilitas() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-extrabold">Detail fasilitas</h1>
      <p className="mt-3 max-w-prose text-muted-foreground">Informasi dan hasil audit satu fasilitas akan tampil di sini.</p>
    </div>
  );
}
