import Link from "next/link";
import { getCurrentUser } from "@/lib/dal";
import { homeForRole } from "@/lib/session";
import { LogoutButton } from "./logout-button";

const navLink = "rounded px-2 py-1 text-sm font-semibold underline-offset-4 hover:underline";

export async function AuthNav() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link href="/login" className={navLink}>
          Masuk
        </Link>
        <Link href="/register" className="rounded bg-blue-800 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-900">
          Daftar
        </Link>
      </div>
    );
  }

  return (
    <nav aria-label="Navigasi akun" className="flex flex-wrap items-center justify-end gap-1 sm:gap-2">
      {user.role === "public_user" && (
        <>
          <Link href="/saved" className={navLink}>
            Tersimpan
          </Link>
          <Link href="/my-reports" className={navLink}>
            Laporan Saya
          </Link>
        </>
      )}
      {user.role !== "public_user" && (
        <Link href={homeForRole(user.role)} className={navLink}>
          Dashboard
        </Link>
      )}
      <span className="hidden max-w-32 truncate text-sm text-gray-700 sm:inline">{user.nama}</span>
      <LogoutButton />
    </nav>
  );
}
