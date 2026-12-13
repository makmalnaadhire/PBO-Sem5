import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { AuthNav } from "@/components/auth-nav";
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
  description: "Platform audit & transparansi aksesibilitas infrastruktur fisik",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <header data-site-nav className="flex items-center justify-between border-b border-gray-300 px-4 py-3">
          <Link href="/" className="text-lg font-bold">
            EduTrax
          </Link>
          <Suspense fallback={<div className="h-8" />}>
            <AuthNav />
          </Suspense>
        </header>
        <div className="flex-1">{children}</div>
      </body>
    </html>
  );
}
