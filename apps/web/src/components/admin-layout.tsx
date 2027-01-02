"use client";

import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { AccessibilityMenu } from "./accessibility-menu";
import { BrandMark } from "./brand-mark";
import { LogoutButton } from "./logout-button";

type AdminSection =
  | "ringkasan"
  | "institusi"
  | "verifikasi"
  | "master-audit"
  | "penugasan"
  | "moderasi"
  | "audit-log";

interface AdminLayoutProps {
  active: AdminSection;
  kicker: string;
  title: string;
  description: string;
  email: string;
  children: ReactNode;
}

const NAV_ITEMS: Array<{
  section: AdminSection;
  href: string;
  label: string;
}> = [
  { section: "ringkasan", href: "/admin", label: "Ringkasan" },
  { section: "institusi", href: "/admin/institusi", label: "Institusi" },
  {
    section: "verifikasi",
    href: "/admin/auditor",
    label: "Verifikasi auditor",
  },
  {
    section: "master-audit",
    href: "/admin/master-audit",
    label: "Master audit",
  },
  { section: "penugasan", href: "/admin/penugasan", label: "Penugasan audit" },
  { section: "moderasi", href: "/admin/moderasi", label: "Moderasi" },
  { section: "audit-log", href: "/admin/audit-log", label: "Audit log" },
];

export function AdminLayout({
  active,
  kicker,
  title,
  description,
  email,
  children,
}: AdminLayoutProps) {
  const menuId = useId();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside
        className="paint-surface paint-surface--sidebar flex flex-col p-5 md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:self-start md:overflow-y-auto"
        onKeyDown={(event) => {
          if (event.key === "Escape" && menuOpen) {
            setMenuOpen(false);
          }
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-2 px-3.5">
          <Link
            href="/"
            className="inline-flex min-h-11 flex-none items-center gap-2.5 whitespace-nowrap text-xl font-extrabold tracking-[-0.02em] text-on-paint no-underline"
          >
            <BrandMark />
            <span>EduTrax</span>
          </Link>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <button
              type="button"
              className="on-paint-control w-auto! md:hidden"
              aria-expanded={menuOpen}
              aria-controls={menuId}
              onClick={() => setMenuOpen((current) => !current)}
            >
              {menuOpen ? "Tutup menu" : "Menu"}
            </button>
            <AccessibilityMenu />
          </div>
        </div>
        <div
          id={menuId}
          className={`${menuOpen ? "block" : "hidden"} md:block`}
        >
          <nav
            aria-label="Menu admin"
            className="mt-5 grid grid-cols-2 gap-1 md:grid-cols-1"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = item.section === active;
              return (
                <Link
                  key={item.section}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`admin-nav-link${
                    isActive ? " admin-nav-link--active" : ""
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-6 space-y-3 px-3.5">
            <LogoutButton onPaint fullWidth />
            <p className="break-all text-xs leading-5 text-on-paint-muted">
              {email}
            </p>
          </div>
        </div>
      </aside>

      <main
        id="konten"
        className="min-w-0 flex-1 px-5 py-8 sm:px-8 sm:py-9 lg:px-10"
      >
        <header>
          <p className="sr-only">{kicker}</p>
          <h1 className="text-[clamp(2rem,3.4vw,2.25rem)] leading-[1.12] font-extrabold tracking-[-0.03em] text-balance">
            {title}
          </h1>
          <p className="mt-2 max-w-[65ch] text-muted">{description}</p>
        </header>
        <div className="mt-7">{children}</div>
      </main>
    </div>
  );
}
