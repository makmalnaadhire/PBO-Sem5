import type { Metadata } from "next";
import Link from "next/link";
import { HeroScene } from "@/components/hero-scene";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Halaman tidak ditemukan",
};

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="paint-surface flex flex-1 flex-col">
        <HeroScene />
        <SiteHeader embedded />
        <main id="konten" className="flex-1">
          <div className="page-container pt-8 pb-12 sm:pt-10 lg:pr-[clamp(384px,calc(50%-176px),500px)] lg:pb-[4.5rem]">
            <p className="kicker">404 · Halaman tidak ditemukan</p>
            <h1 className="mt-3 max-w-3xl text-[clamp(2.125rem,5vw,3.75rem)] leading-[1.12] font-extrabold tracking-[-0.03em] text-on-paint">
              Halaman yang Anda cari tidak tersedia
            </h1>
            <p className="mt-5 max-w-prose text-lg leading-8 text-on-paint-muted">
              Alamat mungkin sudah berubah atau halaman pernah dihapus. Kembali
              ke direktori untuk mencari institusi dan fasilitas publik Kota
              Balikpapan.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/" className="on-paint-control min-h-12 px-5">
                Kembali ke direktori
              </Link>
            </div>
          </div>
        </main>
      </div>
      <SiteFooter />
    </div>
  );
}
