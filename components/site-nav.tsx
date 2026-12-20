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
import { keluar } from "@/app/masuk/aksi";
import {
  TAUTAN_AKSI,
  TAUTAN_DAFTAR,
  TAUTAN_LAPORAN_MASUK,
  TAUTAN_UTAMA,
  tautanAktif,
} from "@/lib/navigasi";
import { LABEL_PERAN, PERAN_AUDIT, type Peran } from "@/lib/peran";
import { cn } from "@/lib/utils";

const KELAS_TAUTAN =
  "inline-flex min-h-11 items-center rounded-md px-3 font-semibold text-foreground underline-offset-4 hover:bg-muted hover:underline aria-[current=page]:text-primary aria-[current=page]:underline aria-[current=page]:decoration-2";

function DaftarTautan({
  pathname,
  akun,
  vertikal = false,
  onPilih,
}: {
  pathname: string | null;
  akun: AkunHeader;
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
      {akun && PERAN_AUDIT.includes(akun.peran) && (
        <li>
          <Link
            href={TAUTAN_LAPORAN_MASUK.href}
            onClick={onPilih}
            aria-current={tautanAktif(pathname, TAUTAN_LAPORAN_MASUK.href) ? "page" : undefined}
            className={cn(KELAS_TAUTAN, vertikal && "w-full text-lg")}
          >
            {TAUTAN_LAPORAN_MASUK.label}
          </Link>
        </li>
      )}
    </ul>
  );
}

/** Akun yang tampil di header. undefined = sesi belum terbaca (fallback prerender). */
export type AkunHeader = { nama: string; peran: Peran } | null | undefined;

function TautanAksi({
  pathname,
  akun,
  vertikal = false,
  onPilih,
}: {
  pathname: string | null;
  akun: AkunHeader;
  vertikal?: boolean;
  onPilih?: () => void;
}) {
  const [laporkan, masuk] = TAUTAN_AKSI;
  return (
    <div className={cn("flex gap-2", vertikal ? "flex-col" : "flex-wrap items-center")}>
      <Link
        href={laporkan.href}
        onClick={onPilih}
        aria-current={tautanAktif(pathname, laporkan.href) ? "page" : undefined}
        className={cn(buttonVariants({ variant: "outline", className: "text-base" }))}
      >
        {laporkan.label}
      </Link>

      {akun === null && (
        <>
          <Link
            href={masuk.href}
            onClick={onPilih}
            aria-current={tautanAktif(pathname, masuk.href) ? "page" : undefined}
            className={cn(buttonVariants({ className: "text-base" }))}
          >
            {masuk.label}
          </Link>
          <Link
            href={TAUTAN_DAFTAR.href}
            onClick={onPilih}
            aria-current={tautanAktif(pathname, TAUTAN_DAFTAR.href) ? "page" : undefined}
            className={cn(KELAS_TAUTAN, vertikal && "w-full text-lg")}
          >
            {TAUTAN_DAFTAR.label}
          </Link>
        </>
      )}

      {akun && (
        <form
          action={keluar}
          className={cn("flex gap-2", vertikal ? "flex-col" : "items-center")}
        >
          <p className="flex flex-col leading-tight">
            <span className="font-semibold">{akun.nama}</span>
            <span className="text-sm text-muted-foreground">{LABEL_PERAN[akun.peran]}</span>
          </p>
          <button
            type="submit"
            className={cn(buttonVariants({ variant: "outline", className: "text-base" }))}
          >
            Keluar
          </button>
        </form>
      )}
    </div>
  );
}

/** Navigasi header. pathname null dipakai sebagai fallback Suspense saat prerender. */
export function Navigasi({
  pathname,
  akun,
}: {
  pathname: string | null;
  akun: AkunHeader;
}) {
  const [terbuka, setTerbuka] = useState(false);
  const tutup = () => setTerbuka(false);

  return (
    <>
      <div className="hidden flex-wrap items-center gap-x-4 gap-y-2 md:flex">
        <nav aria-label="Navigasi utama">
          <DaftarTautan pathname={pathname} akun={akun} />
        </nav>
        <TautanAksi pathname={pathname} akun={akun} />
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
            <DaftarTautan pathname={pathname} akun={akun} vertikal onPilih={tutup} />
          </nav>
          <TautanAksi pathname={pathname} akun={akun} vertikal onPilih={tutup} />
        </SheetContent>
      </Sheet>
    </>
  );
}

export function SiteNav({ akun }: { akun: AkunHeader }) {
  const pathname = usePathname();
  return <Navigasi pathname={pathname} akun={akun} />;
}
