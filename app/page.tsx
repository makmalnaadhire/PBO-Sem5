import type { Metadata } from "next";
import { BerandaFasilitas } from "@/components/beranda-fasilitas";
import { daftarFasilitas } from "@/lib/queries";

export const metadata: Metadata = { title: "Peta fasilitas" };

export default async function HalamanPeta() {
  const fasilitas = await daftarFasilitas();

  return (
    <div className="mx-auto max-w-screen-2xl px-4 py-8">
      <h1 className="text-3xl font-extrabold">Fasilitas di Balikpapan</h1>

      <p className="mt-3 inline-flex rounded-md border border-input bg-muted px-3 py-2 font-semibold text-foreground">
        Data contoh — belum hasil audit lapangan
      </p>

      <BerandaFasilitas fasilitas={fasilitas} />
    </div>
  );
}
