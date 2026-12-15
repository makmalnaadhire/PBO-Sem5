import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Commissioner, Red_Hat_Display } from "next/font/google";
import { AuthNav } from "@/components/auth-nav";
import { Icon } from "@/components/icons";
import { AccessibilityMenu } from "@/components/accessibility-menu";
import { T, UiPreferencesProvider } from "@/components/ui-preferences";
import { PREFERENCES_SCRIPT } from "@/lib/ui-preferences-config";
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
    // suppressHydrationWarning hanya di <html>: script di <head> mengubah lang & atribut data-* sebelum hydration.
    <html lang="id" suppressHydrationWarning className={`${bodyFont.variable} ${displayFont.variable} h-full antialiased`}>
      <head>
        {/* Berjalan sinkron sebelum paint pertama: pasang preferensi tersimpan (kontras, ukuran teks, dll.) agar tidak berkedip. */}
        <script dangerouslySetInnerHTML={{ __html: PREFERENCES_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <UiPreferencesProvider>
          <a href="#main-content" className="skip-link"><T id="Lewati ke konten utama" en="Skip to main content" /></a>
          {/*
            Header gaya papan petunjuk: hijau tua + garis aksen mint 4px.
            Satu baris flex; urutan diatur dengan `order` (lihat components/header-nav.tsx):
            desktop = logo · navigasi role · Aksesibilitas · akun; mobile = logo · Aksesibilitas · Menu (+ panel).
            `relative` di kontainer = jangkar panel Aksesibilitas & menu akun.
          */}
          <header data-site-nav className="border-b-4 border-accent bg-brand-strong text-on-brand">
            <div className="relative mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5">
              <Link href="/" className="order-1 mr-auto inline-flex min-h-11 shrink-0 items-center gap-3 rounded-control pr-1 text-on-brand">
                <span aria-hidden="true" className="grid size-11 place-items-center rounded-control bg-accent-fill text-on-accent">
                  <Icon name="accessibleForward" className="size-7" />
                </span>
                <span className="font-display text-xl leading-tight font-extrabold tracking-tight">
                  EduTrax<span className="sr-only font-bold 2xl:not-sr-only"> · Universitas Mulia</span>
                </span>
              </Link>
              <div className="order-3">
                <AccessibilityMenu />
              </div>
              <Suspense fallback={<div className="order-4 h-11 w-11" />}>
                <AuthNav />
              </Suspense>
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
