import Link from "next/link";
import { getCurrentUser } from "@/lib/dal";
import { homeForRole } from "@/lib/session";
import { Icon } from "./icons";
import { LogoutButton } from "./logout-button";
import { T } from "./ui-preferences";

// Tautan di header gelap (teks putih 15.43:1 di brand-strong).
const navLink = "inline-flex min-h-11 items-center rounded-control px-3 text-base font-semibold text-on-brand underline-offset-4 hover:bg-brand hover:underline";

export async function AuthNav() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/login" className={navLink}>
          <T id="Masuk" en="Sign in" />
        </Link>
        <Link href="/register" className="inline-flex min-h-11 items-center rounded-control bg-accent-fill px-4 text-base font-bold text-on-accent hover:underline">
          <T id="Daftar" en="Register" />
        </Link>
      </div>
    );
  }

  return (
    <nav aria-labelledby="account-nav-label" className="flex flex-wrap items-center justify-end gap-1 sm:gap-2">
      <span id="account-nav-label" className="sr-only"><T id="Navigasi akun" en="Account navigation" /></span>
      {user.role === "public_user" && (
        <>
          <Link href="/saved" className={navLink}>
            <T id="Gedung Tersimpan" en="Saved Buildings" />
          </Link>
          <Link href="/my-reports" className={navLink}>
            <T id="Laporan Saya" en="My Reports" />
          </Link>
        </>
      )}
      {user.role !== "public_user" && (
        <Link href={homeForRole(user.role)} className={navLink}>
          <T id="Dashboard" en="Dashboard" />
        </Link>
      )}
      <span className="inline-flex min-h-11 max-w-48 items-center gap-1.5 truncate px-1 text-base text-on-brand"><Icon name="person" className="size-5" />{user.nama}</span>
      <LogoutButton />
    </nav>
  );
}
