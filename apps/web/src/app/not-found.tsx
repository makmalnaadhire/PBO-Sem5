import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Halaman tidak ditemukan",
};

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="konten" className="flex-1">
        <div className="mx-auto w-full max-w-[1120px] px-5 py-16 sm:px-6 sm:py-24">
          <p className="kicker">404 · Halaman tidak ditemukan</p>
          <h1 className="mt-3 max-w-3xl text-[clamp(2.25rem,5vw,3.75rem)] leading-[1.05] font-extrabold tracking-[-0.03em]"> 
            Halaman yang Anda cari tidak tersedia
          </h1>
          <p className="mt-5 max-w-prose text-lg leading-8 text-muted">
            Alamat mungkin sudah berubah atau halaman pernah dihapus. Kembali
            ke direktori untuk mencari institusi dan fasilitas publik Kota
            Balikpapan.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/" className="btn-primary">
              Kembali ke direktori
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
