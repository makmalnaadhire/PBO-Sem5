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
  LABEL_MENU_AUDITOR,
  TAUTAN_AKSI,
  TAUTAN_AUDITOR,
  TAUTAN_DAFTAR,
  TAUTAN_UTAMA,
  tautanAktif,
} from "@/lib/navigasi";
import { LABEL_PERAN, PERAN_AUDIT, type Peran } from "@/lib/peran";
import { cn } from "@/lib/utils";

/** Akun yang tampil di header. undefined = sesi belum terbaca (fallback prerender). */
export type AkunHeader = { nama: string; peran: Peran } | null | undefined;

// "gelap" = di atas header hijau tua (desktop); selain itu di atas Sheet putih.
const KELAS_TAUTAN_GELAP =
  "inline-flex min-h-11 items-center rounded-md px-2 font-semibold text-primary-foreground underline-offset-4 hover:bg-primary-hover hover:underline aria-[current=page]:underline aria-[current=page]:decoration-2 xl:px-3";
const KELAS_TAUTAN_TERANG =
  "inline-flex min-h-11 items-center rounded-md px-3 font-semibold text-foreground underline-offset-4 hover:bg-muted hover:underline aria-[current=page]:text-primary aria-[current=page]:underline aria-[current=page]:decoration-2";

const KELAS_TOMBOL_GELAP_KOSONG =
  "border-primary-foreground bg-transparent text-base text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground";
const KELAS_TOMBOL_GELAP_ISI =
  "bg-primary-foreground text-base text-primary hover:bg-primary-soft-hover";

function DaftarTautan({
  pathname,
  gelap = false,
  vertikal = false,
  onPilih,
}: {
  pathname: string | null;
  gelap?: boolean;
  vertikal?: boolean;
  onPilih?: () => void;
}) {
  return (
    <ul className={cn("flex gap-1", vertikal ? "flex-col" : "flex-wrap items-center justify-center")}>
      {TAUTAN_UTAMA.map(({ href, label }) => (
        <li key={href}>
          <Link
            href={href}
            onClick={onPilih}
            aria-current={tautanAktif(pathname, href) ? "page" : undefined}
            className={cn(gelap ? KELAS_TAUTAN_GELAP : KELAS_TAUTAN_TERANG, vertikal && "w-full text-lg")}
          >
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Tombol Laporkan, Masuk/Daftar atau blok akun + Keluar. */
function TautanAksi({
  pathname,
  akun,
  gelap = false,
  vertikal = false,
  onPilih,
}: {
  pathname: string | null;
  akun: AkunHeader;
  gelap?: boolean;
  vertikal?: boolean;
  onPilih?: () => void;
}) {
  const [laporkan, masuk] = TAUTAN_AKSI;
  const kelasTautan = gelap ? KELAS_TAUTAN_GELAP : KELAS_TAUTAN_TERANG;

  return (
    <div
      className={cn(
        "flex gap-2",
        vertikal ? "flex-col" : "shrink-0 items-center",
      )}
    >
      <Link
        href={laporkan.href}
        onClick={onPilih}
        aria-current={tautanAktif(pathname, laporkan.href) ? "page" : undefined}
        className={cn(
          buttonVariants({ variant: "outline", className: "text-base" }),
          gelap && KELAS_TOMBOL_GELAP_KOSONG,
        )}
      >
        {laporkan.label}
      </Link>

      {akun === null && (
        <>
          <Link
            href={masuk.href}
            onClick={onPilih}
            aria-current={tautanAktif(pathname, masuk.href) ? "page" : undefined}
            className={cn(
              buttonVariants({ className: "text-base" }),
              gelap && KELAS_TOMBOL_GELAP_ISI,
            )}
          >
            {masuk.label}
          </Link>
          <Link
            href={TAUTAN_DAFTAR.href}
            onClick={onPilih}
            aria-current={tautanAktif(pathname, TAUTAN_DAFTAR.href) ? "page" : undefined}
            className={cn(kelasTautan, vertikal && "w-full text-lg")}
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
          <p
            className={cn(
              "flex items-baseline gap-1.5 text-sm",
              !vertikal && "max-w-[14rem]",
            )}
          >
            <span className="truncate font-semibold">{akun.nama}</span>
            <span
              className={cn(
                "shrink-0",
                gelap ? "text-primary-foreground-muted" : "text-muted-foreground",
              )}
            >
              <span aria-hidden="true">· </span>
              {LABEL_PERAN[akun.peran]}
            </span>
          </p>
          <button
            type="submit"
            className={cn(
              buttonVariants({ variant: "outline", className: "text-base" }),
              gelap && KELAS_TOMBOL_GELAP_KOSONG,
            )}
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
  const adalahAuditor = !!akun && PERAN_AUDIT.includes(akun.peran);

  return (
    <>
      {/* ≥1024px: satu baris. Kiri (logo, di layout), tengah (menu), kanan (aksi). */}
      <div className="hidden min-w-0 flex-1 items-center gap-x-2 lg:flex">
        <nav aria-label="Navigasi utama" className="min-w-0 flex-1">
          <DaftarTautan pathname={pathname} gelap />
        </nav>
        <TautanAksi pathname={pathname} akun={akun} gelap />
      </div>

      <Sheet open={terbuka} onOpenChange={setTerbuka}>
        <SheetTrigger
          aria-expanded={terbuka}
          className={cn(
            buttonVariants({ variant: "outline", className: "lg:hidden" }),
            KELAS_TOMBOL_GELAP_KOSONG,
          )}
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
          {adalahAuditor && (
            <nav aria-label={LABEL_MENU_AUDITOR} className="rounded-lg bg-bilah p-3">
              <p className="px-3 text-sm font-semibold text-muted-foreground">
                {LABEL_MENU_AUDITOR}
              </p>
              <ul className="mt-1 flex flex-col gap-1">
                {TAUTAN_AUDITOR.map(({ href, label }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={tutup}
                      aria-current={tautanAktif(pathname, href) ? "page" : undefined}
                      className={cn(KELAS_TAUTAN_TERANG, "w-full text-lg")}
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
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
