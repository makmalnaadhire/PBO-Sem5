import type { ReactNode } from "react";
import { HeroScene } from "./hero-scene";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

interface InfoPageProps {
  title: string;
  lead: string;
  scene?: boolean;
  heroExtra?: ReactNode;
  children: ReactNode;
}

/** Kerangka halaman informasi publik: Tentang, Cara kerja, dan Bantuan. */
export function InfoPage({
  title,
  lead,
  scene = false,
  heroExtra,
  children,
}: InfoPageProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="paint-surface">
        {scene && <HeroScene />}
        <SiteHeader embedded />
        <div
          className={`enter-stagger mx-auto w-full max-w-[1120px] px-5 pt-8 pb-12 sm:px-6 sm:pt-10 ${
            scene ? "lg:min-h-[21rem] lg:pr-[384px] lg:pb-[4.5rem]" : ""
          }`}
        >
          <h1 className="max-w-[20ch] text-[clamp(2.125rem,5vw,3.5rem)] leading-[1.12] font-extrabold tracking-[-0.03em] text-on-paint">
            {title}
          </h1>
          <p className="mt-5 max-w-[60ch] text-lg leading-8 text-on-paint-muted">
            {lead}
          </p>
          {heroExtra}
        </div>
      </div>
      <main id="konten" className="flex-1">
        <div className="mx-auto w-full max-w-[1120px] space-y-14 px-5 py-10 sm:px-6 sm:py-14">
          {children}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

export function InfoHeading({
  id,
  children,
}: {
  id: string;
  children: ReactNode;
}) {
  return (
    <h2
      id={id}
      className="text-[1.625rem] leading-tight font-extrabold tracking-[-0.02em]"
    >
      {children}
    </h2>
  );
}
