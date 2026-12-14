"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { Icon } from "./icons";
import { T, useUiPreferences } from "./ui-preferences";

/**
 * Pembungkus navigasi header. Di layar md ke atas isinya selalu tampil;
 * di layar kecil isinya dilipat di balik tombol "Menu" (aria-expanded),
 * sehingga HP tetap punya navigasi. Isi dirender sekali saja (tanpa duplikat ID).
 * Tutup dengan Esc (fokus kembali ke tombol) atau otomatis saat tautan di dalamnya dipilih.
 * (Tidak memakai usePathname: header ada di root layout, di luar <Suspense>.)
 */
export function SiteMenu({ children }: { children: ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  const { language } = useUiPreferences();
  const buttonRef = useRef<HTMLButtonElement>(null);

  function closeOnLink(event: MouseEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("a")) setExpanded(false);
  }

  useEffect(() => {
    if (!expanded) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setExpanded(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [expanded]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={expanded}
        aria-controls="site-menu-panel"
        onClick={() => setExpanded(!expanded)}
        className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control border border-outline px-3 text-sm font-bold text-text hover:bg-surface-muted aria-expanded:bg-brand-soft md:hidden"
      >
        <Icon name={expanded ? "close" : "menu"} className="size-5" />
        <span><T id="Menu" en="Menu" /></span>
      </button>
      <div
        id="site-menu-panel"
        aria-label={language === "en" ? "Site menu" : "Menu situs"}
        role="region"
        onClick={closeOnLink}
        className={`${expanded ? "flex" : "hidden"} w-full flex-col items-stretch gap-3 border-t border-border pt-3 pb-1 md:flex md:w-auto md:flex-row md:flex-wrap md:items-center md:justify-end md:gap-x-3 md:gap-y-2 md:border-t-0 md:p-0`}
      >
        {children}
      </div>
    </>
  );
}
