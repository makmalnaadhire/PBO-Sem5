import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { NavLinks, SiteNav } from "@/components/site-nav";
import { Button } from "@/components/ui/button";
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

        <header className="border-b border-border bg-card">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3">
            <Link
              href="/"
              className="flex min-h-11 flex-col justify-center rounded-md"
            >
              <span className="text-xl font-extrabold text-primary">
                EduTrax
              </span>
              <span className="text-sm text-muted-foreground">
                Aksesibilitas fasilitas umum · Balikpapan
              </span>
            </Link>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <Suspense fallback={<NavLinks pathname={null} />}>
                <SiteNav />
              </Suspense>
              <Button type="button">Masuk auditor</Button>
            </div>
          </div>
        </header>

        <main id="konten" className="flex-1">
          {children}
        </main>
      </body>
    </html>
  );
}
