import Link from "next/link";
import { getCurrentUser } from "@/lib/dal";
import { homeForRole } from "@/lib/session";
import { LogoutButton } from "./logout-button";
import { T } from "./ui-preferences";

const navLink = "inline-flex min-h-11 items-center rounded-control px-3 text-sm font-semibold text-text underline-offset-4 hover:bg-surface-muted hover:underline";

export async function AuthNav() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link href="/login" className={navLink}>
          <T id="Masuk" en="Sign in" />
        </Link>
        <Link href="/register" className="inline-flex min-h-11 items-center rounded-control bg-brand px-4 text-sm font-semibold text-on-brand hover:bg-brand-hover">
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
      <span className="hidden max-w-32 truncate px-1 text-sm text-text-muted sm:inline">{user.nama}</span>
      <LogoutButton />
    </nav>
  );
}
