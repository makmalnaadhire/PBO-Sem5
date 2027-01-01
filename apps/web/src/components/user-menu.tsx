"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { isAreaPathForUser } from "@/lib/session";
import type { AuthUser } from "@/lib/types";
import { LogoutButton } from "./logout-button";

const USER_LINKS = [
  { href: "/lapor", label: "Lapor kendala" },
  { href: "/laporan-saya", label: "Laporan saya" },
  { href: "/bookmark", label: "Bookmark" },
  { href: "/akun", label: "Profil" },
];

function initialsOf(fullName: string): string {
  const words = fullName.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? (words[words.length - 1][0] ?? "") : "";
  return `${first}${last}`.toUpperCase();
}

/**
 * Menu akun pengguna di header. Mulai 768px berupa tombol nama yang membuka
 * panel; di layar lebih kecil isinya langsung tampil di dalam menu utama.
 */
export function UserMenu({ user }: { user: AuthUser }) {
  const pathname = usePathname() ?? "/";
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const areaActive = isAreaPathForUser(user, pathname);

  useEffect(() => {
    if (!open) {
      return;
    }
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  return (
    <div
      ref={rootRef}
      className="user-menu"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.stopPropagation();
          setOpen(false);
          triggerRef.current?.focus();
        }
      }}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (next && !event.currentTarget.contains(next)) {
          setOpen(false);
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        className="on-paint-control user-menu-trigger"
        data-active={areaActive || undefined}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
      >
        <span className="user-menu-initials" aria-hidden="true">
          {initialsOf(user.fullName)}
        </span>
        <span className="sr-only">Menu akun </span>
        <span className="user-menu-name max-w-[10rem] truncate">{user.fullName}</span>
        <svg
          className="user-menu-chevron"
          width="0.75rem"
          height="0.75rem"
          viewBox="0 0 12 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M2.5 4.5 6 8l3.5-3.5" />
        </svg>
      </button>

      <div id={panelId} className="user-menu-panel" data-open={open}>
        <div className="user-menu-identity">
          <p className="font-bold break-words">{user.fullName}</p>
          <p className="text-sm break-words text-on-paint-muted">
            {user.email}
          </p>
        </div>
        <nav aria-label="Navigasi pengguna" className="user-menu-links">
          {USER_LINKS.map((link) => {
            const active =
              pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className="on-paint-link"
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="user-menu-logout">
          <LogoutButton onPaint fullWidth />
        </div>
      </div>
    </div>
  );
}
