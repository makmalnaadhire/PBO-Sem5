"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LABEL_MENU_AUDITOR, TAUTAN_AUDITOR, tautanAktif } from "@/lib/navigasi";

/** Bilah tipis di bawah header, hanya di desktop; di mobile isinya ada di Sheet. */
export function BilahAuditor() {
  const pathname = usePathname();
  return (
    <nav
      aria-label={LABEL_MENU_AUDITOR}
      className="hidden border-b border-border bg-bilah lg:block"
    >
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4">
        <p className="text-sm font-semibold text-muted-foreground">{LABEL_MENU_AUDITOR}</p>
        <ul className="flex items-center gap-1">
          {TAUTAN_AUDITOR.map(({ href, label }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={tautanAktif(pathname, href) ? "page" : undefined}
                className="inline-flex min-h-11 items-center rounded-md px-3 font-semibold text-primary underline-offset-4 hover:underline aria-[current=page]:underline aria-[current=page]:decoration-2"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
