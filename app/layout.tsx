import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Commissioner, Red_Hat_Display } from "next/font/google";
import { AuthNav } from "@/components/auth-nav";
import { Icon } from "@/components/icons";
import { SiteMenu } from "@/components/site-menu";
import { T, UiControls, UiPreferencesProvider } from "@/components/ui-preferences";
import "./globals.css";

// Dua keluarga huruf (Aturan Redesain UI): Commissioner untuk isi, label, dan
// angka skor (tabular-nums); Red Hat Display untuk judul.
const bodyFont = Commissioner({
  variable: "--font-body-face",
  subsets: ["latin"],
});

const displayFont = Red_Hat_Display({
  variable: "--font-display-face",
  subsets: ["latin"],
  weight: ["700", "800"],
});

export const metadata: Metadata = {
  title: "EduTrax",
  description: "Platform audit & transparansi aksesibilitas infrastruktur fisik | Physical infrastructure accessibility audit & transparency platform",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${bodyFont.variable} ${displayFont.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <UiPreferencesProvider>
          <a href="#main-content" className="skip-link"><T id="Lewati ke konten utama" en="Skip to main content" /></a>
          {/* Header gaya papan petunjuk: hijau tua + garis aksen mint 4px. */}
          <header data-site-nav className="border-b-4 border-accent bg-brand-strong text-on-brand">
            <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5">
              <Link href="/" className="inline-flex min-h-11 items-center gap-3 rounded-control pr-1 text-on-brand">
                <span aria-hidden="true" className="grid size-11 place-items-center rounded-control bg-accent-fill text-on-accent">
                  <Icon name="accessibleForward" className="size-7" />
                </span>
                <span className="font-display text-xl leading-tight font-extrabold tracking-tight">
                  EduTrax<span className="sr-only font-bold sm:not-sr-only"> · Universitas Mulia</span>
                </span>
              </Link>
              <SiteMenu>
                <UiControls />
                <Suspense fallback={<div className="h-11" />}>
                  <AuthNav />
                </Suspense>
              </SiteMenu>
            </div>
          </header>
          <div id="main-content" tabIndex={-1} className="flex-1">{children}</div>
          <footer data-print-hide className="mt-12 border-t border-border bg-surface">
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-1 px-4 py-6 text-base text-text-muted sm:flex-row sm:items-center sm:justify-between">
              <p className="font-semibold text-text">EduTrax · Universitas Mulia Balikpapan</p>
              <p><T id="Platform audit & transparansi aksesibilitas infrastruktur fisik kampus." en="Campus physical infrastructure accessibility audit & transparency platform." /></p>
            </div>
          </footer>
        </UiPreferencesProvider>
      </body>
    </html>
  );
}
