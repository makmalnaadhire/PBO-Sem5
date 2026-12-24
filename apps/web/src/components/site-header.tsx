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
import { MetallicPaint } from "./MetallicPaint";
import { ThemeToggle } from "./theme-toggle";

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
      <div className="mx-auto flex w-full max-w-[1120px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-3 sm:px-6">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2.5 text-xl font-extrabold tracking-[-0.02em] text-on-paint no-underline"
        >
          <BrandMark />
          <span>EduTrax</span>
        </Link>
        <button
          type="button"
          className="on-paint-control md:hidden"
          aria-expanded={menuOpen}
          aria-controls={menuId}
          onClick={() => setMenuOpen((current) => !current)}
        >
          {menuOpen ? "Tutup menu" : "Menu"}
        </button>
        <div
          id={menuId}
          className={`${menuOpen ? "flex" : "hidden"} w-full min-w-0 flex-col items-stretch gap-3 md:flex md:w-auto md:flex-row md:items-center md:gap-x-3`}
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
            {session.status === "loading" && (
              <span
                className="inline-flex min-h-11 items-center text-[15px] text-on-paint-muted"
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
          <div className="flex flex-wrap items-center gap-2 md:justify-end">
            <ThemeToggle />
            <AccessibilityMenu />
          </div>
        </div>
      </div>
    </header>
  );

  if (embedded) {
    return content;
  }

  return (
    <div className="paint-surface paint-surface--header">
      <MetallicPaint variant="short" />
      {content}
    </div>
  );
}
