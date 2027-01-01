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
import { useScrolled } from "@/lib/use-scrolled";
import { AccessibilityMenu } from "./accessibility-menu";
import { BrandMark } from "./brand-mark";
import { UserMenu } from "./user-menu";

const INFO_LINKS = [
  { href: "/cara-kerja", label: "Cara kerja", icon: "steps" },
  { href: "/tentang", label: "Tentang", icon: "info" },
] as const;

const NAV_ICON_PATHS = {
  directory: "M3 17V6l6-3v14M9 8l8 2v7M2 17h16M6 7v.01M6 10v.01M6 13v.01M13 12.5v.01",
  steps: "M8 5h9M8 10h9M8 15h9M3 5l1 1 2-2M3 10l1 1 2-2M3 15l1 1 2-2",
  info: "M10 2.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15M10 9.5V14M10 6.5v.01",
  area: "M3 3h5v6H3zM12 3h5v3h-5zM12 10h5v7h-5zM3 13h5v4H3z",
};

function NavIcon({ name }: { name: keyof typeof NAV_ICON_PATHS }) {
  return (
    <svg
      className="site-nav-icon"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={NAV_ICON_PATHS[name]} />
    </svg>
  );
}

interface SiteHeaderProps {
  embedded?: boolean;
}

export function SiteHeader({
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
  const accountId = useId();
  const [menuOpen, setMenuOpen] = useState(false);
  const scrolled = useScrolled();

  const content = (
    <header
      className="site-bar"
      data-floating={scrolled || undefined}
      data-guest={session.status === "guest" || undefined}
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
          <nav aria-label="Navigasi utama" className="site-nav">
            <Link
              href="/"
              aria-current={directoryActive ? "page" : undefined}
              className="on-paint-link"
            >
              <NavIcon name="directory" />
              Direktori
            </Link>
            {INFO_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={pathname === link.href ? "page" : undefined}
                className="on-paint-link"
              >
                <NavIcon name={link.icon} />
                {link.label}
              </Link>
            ))}
            {user && user.role !== "user" && areaHref && areaLabel && (
              <Link
                href={areaHref}
                aria-current={areaActive ? "page" : undefined}
                className="on-paint-link"
              >
                <NavIcon name="area" />
                {areaLabel}
              </Link>
            )}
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
          {session.status === "loading" && (
            <p role="status" className="site-account-loading">
              <span className="sr-only">Memeriksa sesi...</span>
            </p>
          )}
          {session.status === "guest" && (
            <nav aria-label="Navigasi akun" className="site-guest">
              <Link href="/masuk" className="on-paint-link">
                Masuk
              </Link>
              <Link href="/daftar" className="site-guest-register">
                Daftar<span className="site-guest-extra"> akun</span>
              </Link>
            </nav>
          )}
          {user?.role === "user" && <UserMenu user={user} />}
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
