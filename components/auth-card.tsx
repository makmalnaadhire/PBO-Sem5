import type { ReactNode } from "react";
import { Icon, type IconName } from "./icons";

/** Kerangka halaman masuk/daftar: pita papan petunjuk hijau tua + kartu form. */
export function AuthCard({ icon, title, intro, children }: { icon: IconName; title: ReactNode; intro: ReactNode; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-lg px-4 py-10 sm:py-14">
      <div className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <div className="flex items-center gap-3 border-b-4 border-accent bg-brand-strong px-card py-5 text-on-brand sm:px-8">
          <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-control bg-accent-fill text-on-accent"><Icon name={icon} className="size-6" /></span>
          <h1 className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">{title}</h1>
        </div>
        <div className="p-card sm:p-8">
          <p className="mb-6 text-base text-text-muted">{intro}</p>
          {children}
        </div>
      </div>
    </main>
  );
}
