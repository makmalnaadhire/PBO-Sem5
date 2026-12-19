import type { Metadata } from "next";

export const metadata: Metadata = { title: "Dashboard" };

export default function HalamanDashboard() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-extrabold">Ringkasan audit aksesibilitas</h1>
      <p className="mt-3 max-w-prose text-muted-foreground">Ringkasan hasil audit seluruh fasilitas akan tampil di sini.</p>
    </div>
  );
}
