import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { SiteFooter } from "@/components/site-footer";
import { Navigasi } from "@/components/site-nav";
import { BilahAuditorAkun, SiteNavAkun } from "@/components/site-nav-akun";
import "./globals.css";

const atkinson = Atkinson_Hyperlegible_Next({
  weight: ["400", "600", "700", "800"],
  subsets: ["latin", "latin-ext"],
  display: "swap",
  fallback: ["system-ui", "sans-serif"],
  adjustFontFallback: false,
  variable: "--font-atkinson",
});

export const metadata: Metadata = {
  title: {
    default: "EduTrax Balikpapan",
    template: "%s · EduTrax Balikpapan",
  },
  description: "Audit aksesibilitas fasilitas umum di Kota Balikpapan.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${atkinson.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <a
          href="#konten"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-md focus:bg-primary focus:px-4 focus:font-semibold focus:text-primary-foreground"
        >
          Lewati ke konten utama
        </a>

        <header className="permukaan-gelap border-b border-primary bg-primary text-primary-foreground">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3 lg:flex-nowrap">
            <Link
              href="/"
              className="flex min-h-11 shrink-0 flex-col justify-center rounded-md"
            >
              <span className="text-xl font-extrabold text-primary-foreground">
                EduTrax
              </span>
              <span className="text-sm text-primary-foreground-muted max-[399px]:sr-only lg:max-xl:sr-only">
                Aksesibilitas fasilitas umum · Balikpapan
              </span>
            </Link>

            {/* Bagian yang membaca cookie sesi; sisa halaman tetap prerender. */}
            <Suspense fallback={<Navigasi pathname={null} akun={undefined} />}>
              <SiteNavAkun />
            </Suspense>
          </div>
        </header>

        {/* Hanya auditor/admin; sesi dibaca per permintaan, jadi di dalam Suspense. */}
        <Suspense fallback={null}>
          <BilahAuditorAkun />
        </Suspense>

        <main id="konten" className="flex-1">
          {children}
        </main>

        <SiteFooter />
      </body>
    </html>
  );
}
