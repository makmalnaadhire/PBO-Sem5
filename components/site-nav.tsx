"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tautan = [
  { href: "/", label: "Peta" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/metode", label: "Metode audit" },
] as const;

function aktif(pathname: string | null, href: string) {
  if (pathname === null) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Navigasi tanpa hook; dipakai juga sebagai fallback Suspense saat prerender. */
export function NavLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Navigasi utama">
      <ul className="flex flex-wrap items-center gap-1">
        {tautan.map(({ href, label }) => {
          const isAktif = aktif(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={isAktif ? "page" : undefined}
                className="inline-flex min-h-11 items-center rounded-md px-3 font-semibold text-foreground underline-offset-4 hover:bg-muted hover:underline aria-[current=page]:text-primary aria-[current=page]:underline aria-[current=page]:decoration-2"
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function SiteNav() {
  const pathname = usePathname();
  return <NavLinks pathname={pathname} />;
}
