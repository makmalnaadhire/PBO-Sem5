import type { ReactNode } from "react";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

interface AuthLayoutProps {
  kicker: string;
  title: string;
  description: string;
  aside: ReactNode;
  children: ReactNode;
}

export function AuthLayout({
  kicker,
  title,
  description,
  aside,
  children,
}: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="konten" className="flex-1">
        <div className="mx-auto w-full max-w-[1120px] px-5 py-8 sm:px-6 sm:py-12">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12">
            <section
              aria-labelledby="auth-title"
              className="contents lg:block lg:border-r lg:border-line lg:pr-12"
            >
              <div className="order-1 min-w-0">
                <p className="kicker">{kicker}</p>
                <h1
                  id="auth-title"
                  className="mt-3 text-[clamp(2rem,4.4vw,3.1rem)] leading-[1.08] font-extrabold tracking-[-0.03em] text-balance"
                >
                  {title}
                </h1>
                <p className="mt-5 max-w-lg text-lg leading-8 text-muted">
                  {description}
                </p>
              </div>
              <div className="order-3 min-w-0 max-w-lg lg:mt-8">{aside}</div>
            </section>
            <div className="order-2 min-w-0 self-start rounded-xl border border-line bg-surface p-5 sm:p-8 lg:order-none lg:p-10">
              {children}
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
