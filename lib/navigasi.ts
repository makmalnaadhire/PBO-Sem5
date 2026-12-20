export const TAUTAN_UTAMA = [
  { href: "/", label: "Beranda" },
  { href: "/peta", label: "Peta" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/metode", label: "Metode" },
  { href: "/tentang", label: "Tentang" },
] as const;

export const TAUTAN_AKSI = [
  { href: "/laporkan", label: "Laporkan" },
  { href: "/masuk", label: "Masuk" },
] as const;

/** Isi bilah "Menu auditor" (dan bagiannya di Sheet mobile); hanya untuk auditor/admin. */
export const LABEL_MENU_AUDITOR = "Menu auditor";
export const TAUTAN_AUDITOR = [{ href: "/laporan-masuk", label: "Laporan masuk" }] as const;

export const TAUTAN_DAFTAR = { href: "/daftar", label: "Daftar" } as const;

/** Apakah tautan `href` mewakili rute `pathname` (halaman /fasilitas/* masuk ke "Peta"). */
export function tautanAktif(pathname: string | null, href: string): boolean {
  if (pathname === null) return false;
  if (href === "/") return pathname === "/";
  if (href === "/peta" && pathname.startsWith("/fasilitas/")) return true;
  return pathname === href || pathname.startsWith(`${href}/`);
}
