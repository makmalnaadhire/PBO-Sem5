"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MenuIcon, XIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { TAUTAN_AKSI, TAUTAN_UTAMA, tautanAktif } from "@/lib/navigasi";
import { cn } from "@/lib/utils";

const KELAS_TAUTAN =
  "inline-flex min-h-11 items-center rounded-md px-3 font-semibold text-foreground underline-offset-4 hover:bg-muted hover:underline aria-[current=page]:text-primary aria-[current=page]:underline aria-[current=page]:decoration-2";

function DaftarTautan({
  pathname,
  vertikal = false,
  onPilih,
}: {
  pathname: string | null;
  vertikal?: boolean;
  onPilih?: () => void;
}) {
  return (
    <ul className={cn("flex gap-1", vertikal ? "flex-col" : "flex-wrap items-center")}>
      {TAUTAN_UTAMA.map(({ href, label }) => (
        <li key={href}>
          <Link
            href={href}
            onClick={onPilih}
            aria-current={tautanAktif(pathname, href) ? "page" : undefined}
            className={cn(KELAS_TAUTAN, vertikal && "w-full text-lg")}
          >
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function TautanAksi({
  pathname,
  vertikal = false,
  onPilih,
}: {
  pathname: string | null;
  vertikal?: boolean;
  onPilih?: () => void;
}) {
  const [laporkan, masuk] = TAUTAN_AKSI;
  return (
    <div className={cn("flex gap-2", vertikal ? "flex-col" : "items-center")}>
      <Link
        href={laporkan.href}
        onClick={onPilih}
        aria-current={tautanAktif(pathname, laporkan.href) ? "page" : undefined}
        className={cn(buttonVariants({ variant: "outline", className: "text-base" }))}
      >
        {laporkan.label}
      </Link>
      <Link
        href={masuk.href}
        onClick={onPilih}
        aria-current={tautanAktif(pathname, masuk.href) ? "page" : undefined}
        className={cn(buttonVariants({ className: "text-base" }))}
      >
        {masuk.label}
      </Link>
    </div>
  );
}

/** Navigasi header. pathname null dipakai sebagai fallback Suspense saat prerender. */
export function Navigasi({ pathname }: { pathname: string | null }) {
  const [terbuka, setTerbuka] = useState(false);
  const tutup = () => setTerbuka(false);

  return (
    <>
      <div className="hidden flex-wrap items-center gap-x-4 gap-y-2 md:flex">
        <nav aria-label="Navigasi utama">
          <DaftarTautan pathname={pathname} />
        </nav>
        <TautanAksi pathname={pathname} />
      </div>

      <Sheet open={terbuka} onOpenChange={setTerbuka}>
        <SheetTrigger
          aria-expanded={terbuka}
          className={cn(buttonVariants({
            variant: "outline",
            className: "text-base md:hidden",
          }))}
        >
          <MenuIcon aria-hidden="true" />
          Menu
        </SheetTrigger>
        <SheetContent side="right" showCloseButton={false} className="p-4 text-base">
          <div className="flex items-center justify-between gap-4">
            <SheetTitle className="text-lg font-bold">Menu</SheetTitle>
            <SheetClose
              className={cn(buttonVariants({ variant: "outline", className: "text-base" }))}
            >
              <XIcon aria-hidden="true" />
              Tutup menu
            </SheetClose>
          </div>
          <nav aria-label="Navigasi utama">
            <DaftarTautan pathname={pathname} vertikal onPilih={tutup} />
          </nav>
          <TautanAksi pathname={pathname} vertikal onPilih={tutup} />
        </SheetContent>
      </Sheet>
    </>
  );
}

export function SiteNav() {
  const pathname = usePathname();
  return <Navigasi pathname={pathname} />;
}
