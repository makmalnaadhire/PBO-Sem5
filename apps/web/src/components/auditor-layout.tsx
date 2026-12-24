"use client";

import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { AccessibilityMenu } from "./accessibility-menu";
import { BrandMark } from "./brand-mark";
import { LogoutButton } from "./logout-button";
import { MetallicPaint } from "./MetallicPaint";

export type AuditorSection =
  | "ringkasan"
  | "tugas"
  | "master-audit"
  | "aktivitas";

interface AuditorLayoutProps {
  active: AuditorSection;
  kicker: string;
  title: string;
  description: string;
  email: string;
  beforeLogout?: () => boolean | Promise<boolean>;
  onLogoutError?: () => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{
  section: AuditorSection;
  href: string;
  label: string;
}> = [
  { section: "ringkasan", href: "/auditor", label: "Ringkasan" },
  { section: "tugas", href: "/auditor/tugas", label: "Tugas audit" },
  {
    section: "master-audit",
    href: "/auditor/master-audit",
    label: "Master audit",
  },
  { section: "aktivitas", href: "/auditor/aktivitas", label: "Aktivitas saya" },
];

export function AuditorLayout({
  active,
  kicker,
  title,
  description,
  email,
  beforeLogout,
  onLogoutError,
  children,
}: AuditorLayoutProps) {
  const menuId = useId();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col">
      <div className="paint-surface paint-surface--header">
        <MetallicPaint variant="short" />
        <header
          onKeyDown={(event) => {
            if (event.key === "Escape" && menuOpen) {
              setMenuOpen(false);
            }
          }}
        >
          <div className="mx-auto flex w-full max-w-[1120px] flex-wrap items-center justify-between gap-x-5 gap-y-2 px-5 py-3 sm:px-6 md:grid md:grid-cols-[auto_minmax(0,1fr)_auto] md:items-start md:gap-x-5 md:gap-y-2">
            <Link
              href="/"
              className="order-1 inline-flex min-h-11 flex-none items-center gap-2.5 whitespace-nowrap text-xl font-extrabold tracking-[-0.02em] text-on-paint no-underline md:col-start-1 md:row-start-1"
            >
              <BrandMark />
              <span>EduTrax</span>
            </Link>
            <div
              id={menuId}
              className={`${menuOpen ? "flex" : "hidden"} order-3 w-full min-w-0 flex-col gap-3 md:order-2 md:col-start-2 md:row-start-1 md:flex md:w-auto md:flex-row md:flex-wrap md:items-center md:justify-end md:gap-x-5 md:gap-y-1`}
            >
              <nav
                aria-label="Navigasi auditor"
                className="flex flex-col items-start gap-1 md:flex-row md:flex-wrap md:items-center md:gap-x-5 md:gap-y-1"
              >
                {NAV_ITEMS.map((item) => {
                  const isActive = item.section === active;
                  return (
                    <Link
                      key={item.section}
                      href={item.href}
                      aria-current={isActive ? "page" : undefined}
                      className="on-paint-link"
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
              <div className="flex flex-wrap items-center gap-2 md:justify-end">
                <span className="hidden max-w-[16rem] truncate text-xs text-on-paint-muted lg:inline">
                  {email}
                </span>
                <LogoutButton
                  onPaint
                  beforeLogout={beforeLogout}
                  onLogoutError={onLogoutError}
                />
              </div>
            </div>
            <div className="order-2 ml-auto flex shrink-0 items-center gap-2 md:order-3 md:col-start-3 md:row-start-1 md:ml-0">
              <button
                type="button"
                className="on-paint-control md:hidden"
                aria-expanded={menuOpen}
                aria-controls={menuId}
                onClick={() => setMenuOpen((current) => !current)}
              >
                {menuOpen ? "Tutup menu" : "Menu"}
              </button>
              <AccessibilityMenu />
            </div>
          </div>
        </header>
      </div>

      <main
        id="konten"
        className="mx-auto w-full max-w-[1120px] flex-1 px-5 py-8 sm:px-6 sm:py-9"
      >
        <header className="mb-7">
          <p className="kicker">{kicker}</p>
          <h1 className="mt-2 max-w-[26ch] text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.12] font-extrabold tracking-[-0.03em] break-words text-balance">
            {title}
          </h1>
          <p className="mt-2 max-w-[70ch] text-muted">{description}</p>
        </header>
        {children}
      </main>
    </div>
  );
}
