"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useState } from "react";
import {
  areaLabelForUser,
  homeForUser,
  isAreaPathForUser,
} from "@/lib/session";
import { useCurrentUser } from "@/lib/use-current-user";
import { AccessibilityMenu } from "./accessibility-menu";
import { BrandMark } from "./brand-mark";

const INFO_LINKS = [
  { href: "/cara-kerja", label: "Cara kerja" },
  { href: "/tentang", label: "Tentang" },
];

interface SiteHeaderProps {
  minimal?: boolean;
  embedded?: boolean;
}

export function SiteHeader({
  minimal = false,
  embedded = false,
}: SiteHeaderProps) {
  const session = useCurrentUser();
  const user = session.user;
  const pathname = usePathname() ?? "/";
  const areaHref = user ? homeForUser(user) : null;
  const areaLabel = user ? areaLabelForUser(user) : null;
  const directoryActive =
    pathname === "/" || pathname.startsWith("/institusi/");
  const areaActive = user ? isAreaPathForUser(user, pathname) : false;
  const menuId = useId();
  const [menuOpen, setMenuOpen] = useState(false);

  const content = (
    <header
      onKeyDown={(event) => {
        if (event.key === "Escape" && menuOpen) {
          setMenuOpen(false);
        }
      }}
    >
      <div className="flex w-full flex-wrap items-center justify-between gap-x-5 gap-y-2 px-5 py-3 sm:px-6 lg:px-8 md:grid md:grid-cols-[auto_minmax(0,1fr)_auto] md:items-start md:gap-x-5 md:gap-y-2">
        <Link
          href="/"
          className="order-1 inline-flex min-h-11 flex-none items-center gap-2.5 whitespace-nowrap text-xl font-extrabold tracking-[-0.02em] text-on-paint no-underline md:col-start-1 md:row-start-1"
        >
          <BrandMark />
          <span>EduTrax</span>
        </Link>
        <div
          id={menuId}
          className={`${menuOpen ? "site-menu--open flex" : "hidden"} order-3 w-full min-w-0 flex-col items-stretch gap-3 md:order-2 md:col-start-2 md:row-start-1 md:flex md:w-auto md:flex-row md:flex-wrap md:items-center md:justify-end md:gap-x-5 md:gap-y-1`}
        >
          <nav
            aria-label="Navigasi utama"
            className="flex flex-col items-start gap-1 md:flex-row md:flex-wrap md:items-center md:gap-x-5 md:gap-y-1"
          >
            <Link
              href="/"
              aria-current={directoryActive ? "page" : undefined}
              className="on-paint-link"
            >
              Direktori
            </Link>
            {!minimal &&
              INFO_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={pathname === link.href ? "page" : undefined}
                  className="on-paint-link"
                >
                  {link.label}
                </Link>
              ))}
            {session.status === "loading" && (
              <span
                className="inline-flex min-h-11 items-center text-[0.9375rem] text-on-paint-muted"
                role="status"
              >
                Memeriksa sesi...
              </span>
            )}
            {!minimal && session.status === "guest" && (
              <>
                <Link href="/masuk" className="on-paint-link">
                  Masuk
                </Link>
                <Link href="/daftar" className="on-paint-link">
                  Daftar akun
                </Link>
              </>
            )}
            {session.status === "authenticated" && areaHref && areaLabel && (
              <Link
                href={areaHref}
                aria-current={areaActive ? "page" : undefined}
                className="on-paint-link"
              >
                {areaLabel}
              </Link>
            )}
          </nav>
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
  );

  if (embedded) {
    return content;
  }

  return (
    <div className="paint-surface paint-surface--header">
      {content}
    </div>
  );
}
