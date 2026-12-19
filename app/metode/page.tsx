import type { Metadata } from "next";

export const metadata: Metadata = { title: "Metode audit" };

export default function HalamanMetode() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-extrabold">Metode audit</h1>
      <p className="mt-3 max-w-prose text-muted-foreground">Penjelasan kriteria dan cara penilaian audit akan tampil di sini.</p>
    </div>
  );
}
