import type { ReactNode } from "react";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="konten" className="flex-1">
        <div className="page-container py-10 sm:py-12">
          {children}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
