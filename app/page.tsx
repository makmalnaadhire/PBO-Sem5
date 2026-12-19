import type { Metadata } from "next";

export const metadata: Metadata = { title: "Peta fasilitas" };

export default function HalamanPeta() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-extrabold">Fasilitas di Balikpapan</h1>
      <p className="mt-3 max-w-prose text-muted-foreground">Peta dan daftar fasilitas umum akan tampil di sini.</p>
    </div>
  );
}
