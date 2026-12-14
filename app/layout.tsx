import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Geist, Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { AuthNav } from "@/components/auth-nav";
import { T, UiControls, UiPreferencesProvider } from "@/components/ui-preferences";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Font display untuk judul (h1–h3). Plus Jakarta Sans dirancang di Indonesia,
// tegas namun ramah, cocok untuk platform audit kampus.
const displayFont = Plus_Jakarta_Sans({
  variable: "--font-display-face",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

export const metadata: Metadata = {
  title: "EduTrax",
  description: "Platform audit & transparansi aksesibilitas infrastruktur fisik | Physical infrastructure accessibility audit & transparency platform",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${geistSans.variable} ${geistMono.variable} ${displayFont.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <UiPreferencesProvider>
          <a href="#main-content" className="skip-link"><T id="Lewati ke konten utama" en="Skip to main content" /></a>
          <header data-site-nav className="border-b border-border bg-surface">
            <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2">
              <Link href="/" className="inline-flex min-h-11 items-center gap-2.5 rounded-control pr-1">
                <span aria-hidden="true" className="grid size-8 place-items-center rounded-control bg-brand text-on-brand">
                  <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 17h14M5 17V8l5-4 5 4v9M8.5 17v-4h3v4" />
                  </svg>
                </span>
                <span className="font-display text-lg leading-tight font-extrabold tracking-tight">
                  EduTrax<span className="font-semibold text-text-muted"> · Universitas Mulia</span>
                </span>
              </Link>
              <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2">
                <UiControls />
                <Suspense fallback={<div className="h-11" />}>
                  <AuthNav />
                </Suspense>
              </div>
            </div>
          </header>
          <div id="main-content" tabIndex={-1} className="flex-1">{children}</div>
        </UiPreferencesProvider>
      </body>
    </html>
  );
}
