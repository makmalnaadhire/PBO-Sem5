"use client";

import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import type { AuthUser } from "@/lib/types";
import { useScrolled } from "@/lib/use-scrolled";
import { AccessibilityMenu } from "./accessibility-menu";
import { BrandMark } from "./brand-mark";
import { NavIcon, type NavIconName } from "./nav-icon";
import { UserMenu, type UserMenuLink } from "./user-menu";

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
  user: AuthUser;
  beforeLogout?: () => boolean | Promise<boolean>;
  onLogoutError?: () => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{
  section: AuditorSection;
  href: string;
  label: string;
  /** Kata kedua, disembunyikan secara visual saat header sempit. */
  labelExtra?: string;
  icon: NavIconName;
}> = [
  { section: "ringkasan", href: "/auditor", label: "Ringkasan", icon: "area" },
  {
    section: "tugas",
    href: "/auditor/tugas",
    label: "Tugas",
    labelExtra: "audit",
    icon: "tasks",
  },
  {
    section: "master-audit",
    href: "/auditor/master-audit",
    label: "Master",
    labelExtra: "audit",
    icon: "ruler",
  },
  {
    section: "aktivitas",
    href: "/auditor/aktivitas",
    label: "Aktivitas",
    labelExtra: "saya",
    icon: "activity",
  },
];

/** Semua halaman auditor sudah ada di navigasi utama. */
const NO_ACCOUNT_LINKS: UserMenuLink[] = [];

export function AuditorLayout({
  active,
  kicker,
  title,
  description,
  user,
  beforeLogout,
  onLogoutError,
  children,
}: AuditorLayoutProps) {
  const menuId = useId();
  const accountId = useId();
  const [menuOpen, setMenuOpen] = useState(false);
  const scrolled = useScrolled();

  return (
    <div className="flex min-h-screen flex-col">
      <div className="paint-surface paint-surface--header">
        <header
          className="site-bar"
          data-area="auditor"
          data-floating={scrolled || undefined}
          data-menu-open={menuOpen || undefined}
          onKeyDown={(event) => {
            if (event.key === "Escape" && menuOpen) {
              setMenuOpen(false);
            }
          }}
        >
          <div className="site-bar-inner flex w-full flex-wrap items-center justify-between gap-x-5 gap-y-2 md:grid md:grid-cols-[auto_minmax(0,1fr)_auto_auto] md:items-center md:gap-x-3 md:gap-y-2">
            <Link
              href="/"
              className="order-1 inline-flex min-h-11 flex-none items-center gap-2.5 whitespace-nowrap text-xl font-extrabold tracking-[-0.02em] text-on-paint no-underline md:col-start-1 md:row-start-1"
            >
              <BrandMark />
              <span className="site-wordmark">EduTrax</span>
            </Link>
            <div
              id={menuId}
              className={`${menuOpen ? "site-menu--open flex" : "hidden"} order-3 w-full min-w-0 flex-col items-stretch gap-3 md:order-2 md:col-start-2 md:row-start-1 md:flex md:w-auto md:flex-row md:flex-wrap md:items-center md:pl-2`}
            >
              <nav aria-label="Navigasi auditor" className="site-nav">
                {NAV_ITEMS.map((item) => (
                  <Link
                    key={item.section}
                    href={item.href}
                    aria-current={item.section === active ? "page" : undefined}
                    className="on-paint-link"
                  >
                    <NavIcon name={item.icon} />
                    <span>
                      {item.label}
                      {item.labelExtra && (
                        <span className="site-nav-extra">
                          {" "}
                          {item.labelExtra}
                        </span>
                      )}
                    </span>
                  </Link>
                ))}
              </nav>
            </div>
            <div className="site-tools order-2 ml-auto flex shrink-0 items-center gap-2 md:order-3 md:col-start-3 md:row-start-1 md:ml-0">
              <button
                type="button"
                className="on-paint-control md:hidden"
                aria-expanded={menuOpen}
                aria-controls={`${menuId} ${accountId}`}
                onClick={() => setMenuOpen((current) => !current)}
              >
                {menuOpen ? "Tutup menu" : "Menu"}
              </button>
              <AccessibilityMenu showLabel />
            </div>
            <div
              id={accountId}
              className={`${menuOpen ? "site-menu--open block" : "hidden"} order-4 w-full min-w-0 md:col-start-4 md:row-start-1 md:block md:w-auto`}
            >
              <UserMenu
                user={user}
                links={NO_ACCOUNT_LINKS}
                markArea={false}
                beforeLogout={beforeLogout}
                onLogoutError={onLogoutError}
              />
            </div>
          </div>
        </header>
      </div>

      <main
        id="konten"
        className="page-container flex-1 py-8 sm:py-9"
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
