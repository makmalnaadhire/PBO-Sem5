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
          <header data-site-nav className="border-b border-border bg-surface">
            <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5">
              <Link href="/" className="inline-flex min-h-11 items-center gap-2.5 rounded-control pr-1">
                <span aria-hidden="true" className="grid size-9 place-items-center rounded-control bg-brand text-on-brand">
                  <Icon name="accessibleForward" className="size-6" />
                </span>
                <span className="font-display text-lg leading-tight font-extrabold tracking-tight">
                  EduTrax<span className="sr-only font-bold text-text-muted sm:not-sr-only"> · Universitas Mulia</span>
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
        </UiPreferencesProvider>
      </body>
    </html>
  );
}
