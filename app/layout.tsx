import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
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

export const metadata: Metadata = {
  title: "EduTrax",
  description: "Platform audit & transparansi aksesibilitas infrastruktur fisik | Physical infrastructure accessibility audit & transparency platform",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <UiPreferencesProvider>
          <a href="#main-content" className="skip-link"><T id="Lewati ke konten utama" en="Skip to main content" /></a>
          <header data-site-nav className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-300 px-4 py-3">
            <Link href="/" className="text-lg font-bold">EduTrax · Universitas Mulia</Link>
            <div className="flex flex-wrap items-center justify-end gap-3">
              <UiControls />
              <Suspense fallback={<div className="h-8" />}>
                <AuthNav />
              </Suspense>
            </div>
          </header>
          <div id="main-content" tabIndex={-1} className="flex-1">{children}</div>
        </UiPreferencesProvider>
      </body>
    </html>
  );
}
