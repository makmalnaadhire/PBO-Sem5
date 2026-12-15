"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { MouseEvent } from "react";
import { Icon, type IconName } from "./icons";
import { LogoutButton } from "./logout-button";
import { T } from "./ui-preferences";
import { useDisclosure } from "./use-disclosure";

export type NavItem = { href: string; id: string; en: string; icon: IconName };
export type NavAccount = { nama: string; email: string; role: "super_admin" | "auditor" | "public_user" };

const ROLE_LABEL: Record<NavAccount["role"], { id: string; en: string }> = {
  super_admin: { id: "Super Admin", en: "Super Admin" },
  auditor: { id: "Auditor", en: "Auditor" },
  public_user: { id: "Pengguna Umum", en: "Public User" },
};

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Bagian header yang bergantung pada sesi (dirender di dalam <Suspense> oleh AuthNav).
 * Mengembalikan beberapa elemen flex yang diurutkan dengan `order` di baris header:
 * desktop  = [logo 1] [nav 2] [Aksesibilitas 3] [akun 4]
 * mobile   = [logo 1] [Aksesibilitas 3] [Menu 4] [panel 5, selebar baris]
 */
export function HeaderNav({ items, account }: { items: NavItem[]; account: NavAccount | null }) {
  const pathname = usePathname();

  return (
    <>
      {/* Desktop: navigasi tengah. Halaman aktif = aria-current + garis bawah aksen (bukan warna saja). */}
      {items.length > 0 && <nav aria-labelledby="main-nav-label" className="order-2 hidden flex-1 justify-center lg:flex">
        <h2 id="main-nav-label" className="sr-only"><T id="Navigasi utama" en="Main navigation" /></h2>
        <ul className="flex items-center gap-1">
          {items.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-t-control border-b-4 px-3 text-base font-semibold text-on-brand hover:bg-brand ${active ? "border-accent font-bold" : "border-transparent"}`}
                >
                  <Icon name={item.icon} className="hidden size-5 xl:block" />
                  <T id={item.id} en={item.en} />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>}

      {/* Desktop: menu akun atau tombol Masuk/Daftar. */}
      <div className="order-4 ml-auto hidden lg:flex">
        {account ? <AccountMenu account={account} items={items} pathname={pathname} /> : <GuestLinks />}
      </div>

      <MobileMenu items={items} account={account} pathname={pathname} />
    </>
  );
}

function RoleBadge({ role, tone }: { role: NavAccount["role"]; tone: "dark" | "light" }) {
  const label = ROLE_LABEL[role];
  return (
    <span className={`inline-flex shrink-0 items-center rounded-pill px-2 text-base font-bold whitespace-nowrap ${tone === "dark" ? "bg-accent-fill text-on-accent" : "border border-brand-ink bg-brand-soft text-brand-ink"}`}>
      <T id={label.id} en={label.en} />
    </span>
  );
}

function GuestLinks({ stacked = false }: { stacked?: boolean }) {
  return (
    <div className={stacked ? "grid gap-2" : "flex items-center gap-2"}>
      <Link href="/login" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-control border border-on-brand px-4 text-base font-semibold text-on-brand hover:bg-brand">
        <Icon name="login" className="size-5" />
        <T id="Masuk" en="Sign in" />
      </Link>
      <Link href="/register" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-control bg-accent-fill px-4 text-base font-bold text-on-accent hover:underline">
        <Icon name="person" className="size-5" />
        <T id="Daftar" en="Register" />
      </Link>
    </div>
  );
}

function AccountMenu({ account, items, pathname }: { account: NavAccount; items: NavItem[]; pathname: string }) {
  const { open, toggle, close, buttonRef, wrapperRef } = useDisclosure();

  function closeOnLink(event: MouseEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("a")) close();
  }

  return (
    <div ref={wrapperRef}>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls="account-menu-panel"
        onClick={toggle}
        className="inline-flex min-h-11 items-center gap-2 rounded-control border border-on-brand px-3 text-base font-semibold text-on-brand hover:bg-brand aria-expanded:bg-brand"
      >
        <Icon name="person" className="size-5" />
        <span className="max-w-32 truncate xl:max-w-48">{account.nama}</span>
        <RoleBadge role={account.role} tone="dark" />
        <span className="sr-only"><T id="(menu akun)" en="(account menu)" /></span>
        <Icon name="expandMore" className={`size-5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      <div
        id="account-menu-panel"
        hidden={!open}
        onClick={closeOnLink}
        className="absolute top-full right-4 z-40 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-card border-2 border-outline bg-surface p-card text-text shadow-overlay"
      >
        <div className="border-b border-border pb-3">
          <p className="font-bold break-words">{account.nama}</p>
          <p className="text-base break-all text-text-muted">{account.email}</p>
          <p className="mt-2"><RoleBadge role={account.role} tone="light" /></p>
        </div>
        <ul className="mt-3 space-y-1">
          {items.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-11 items-center gap-2 rounded-control border-l-4 px-3 text-base font-semibold text-text hover:bg-surface-muted ${active ? "border-brand-ink bg-brand-soft font-bold underline underline-offset-4" : "border-transparent"}`}
                >
                  <Icon name={item.icon} className="size-5 text-brand-ink" />
                  <T id={item.id} en={item.en} />
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="mt-3 border-t border-border pt-3">
          <LogoutButton tone="light" />
        </div>
      </div>
    </div>
  );
}

function MobileMenu({ items, account, pathname }: { items: NavItem[]; account: NavAccount | null; pathname: string }) {
  const { open, toggle, close, buttonRef, wrapperRef } = useDisclosure();

  function closeOnLink(event: MouseEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("a")) close();
  }

  return (
    // display:contents agar tombol dan panel tetap jadi item flex header (urutan 4 dan 5).
    <div ref={wrapperRef} className="contents lg:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu-panel"
        onClick={toggle}
        className="order-4 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control border border-on-brand px-3 text-base font-bold text-on-brand hover:bg-brand aria-expanded:bg-brand lg:hidden"
      >
        <Icon name={open ? "close" : "menu"} className="size-5" />
        <T id="Menu" en="Menu" />
      </button>

      <div id="mobile-menu-panel" hidden={!open} onClick={closeOnLink} className="order-5 w-full border-t border-on-brand/30 pt-3 pb-1 lg:hidden">
        {items.length > 0 && (
          <nav aria-labelledby="mobile-nav-label">
            <h2 id="mobile-nav-label" className="sr-only"><T id="Navigasi utama" en="Main navigation" /></h2>
            <ul className="space-y-1">
              {items.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`flex min-h-11 items-center gap-2 rounded-control border-l-4 px-3 text-base font-semibold text-on-brand hover:bg-brand ${active ? "border-accent bg-brand font-bold underline underline-offset-4" : "border-transparent"}`}
                    >
                      <Icon name={item.icon} className="size-5" />
                      <T id={item.id} en={item.en} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}

        {account ? (
          <div className={`${items.length > 0 ? "mt-3 border-t border-on-brand/30 pt-3" : ""} space-y-3`}>
            <div className="flex flex-wrap items-center gap-2 text-on-brand">
              <Icon name="person" className="size-5" />
              <span className="font-semibold break-words">{account.nama}</span>
              <RoleBadge role={account.role} tone="dark" />
            </div>
            <LogoutButton />
          </div>
        ) : (
          <GuestLinks stacked />
        )}
      </div>
    </div>
  );
}
