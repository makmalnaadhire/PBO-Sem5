import Link from "next/link";
import type { ReactNode } from "react";
import { LogoutButton } from "./logout-button";

export type UserSection =
  | "ringkasan"
  | "lapor"
  | "laporan"
  | "bookmark";

interface UserLayoutProps {
  active: UserSection;
  kicker: string;
  title: string;
  description: string;
  email?: string;
  children: ReactNode;
}

const NAV_ITEMS: Array<{
  section: UserSection;
  href: string;
  label: string;
}> = [
  { section: "ringkasan", href: "/akun", label: "Ringkasan" },
  { section: "lapor", href: "/lapor", label: "Lapor kendala" },
  { section: "laporan", href: "/laporan-saya", label: "Laporan saya" },
  { section: "bookmark", href: "/bookmark", label: "Bookmark" },
];

export function UserLayout({
  active,
  kicker,
  title,
  description,
  email,
  children,
}: UserLayoutProps) {
  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="kicker">{kicker}</p>
          <h1 className="mt-2 text-[clamp(1.9rem,3.8vw,2.5rem)] leading-[1.1] font-extrabold tracking-[-0.03em] break-words text-balance">
            {title}
          </h1>
        </div>
        <LogoutButton />
      </div>

      <nav
        aria-label="Navigasi pengguna"
        className="mt-5 flex flex-wrap items-center gap-1 border-y border-line py-2"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = item.section === active;
          return (
            <Link
              key={item.section}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`inline-flex min-h-11 items-center rounded-lg px-3 text-[0.9375rem] font-semibold no-underline motion-full:transition-[color,background-color,border-color] ${
                isActive
                  ? "bg-surface text-primary shadow-[inset_0_-3px_0_var(--primary)]"
                  : "text-muted hover:text-text"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
        {email && (
          <span className="ml-auto min-w-0 break-all px-2 text-sm text-muted">
            {email}
          </span>
        )}
      </nav>

      <p className="mt-5 max-w-prose text-muted">{description}</p>
      <div className="mt-7">{children}</div>
    </div>
  );
}
