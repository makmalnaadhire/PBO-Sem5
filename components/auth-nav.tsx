import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/dal";
import { homeForRole } from "@/lib/session";

export async function AuthNav() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="flex items-center gap-3 text-sm">
        <Link href="/login" className="font-semibold underline">
          Masuk
        </Link>
        <Link href="/register" className="rounded bg-blue-800 px-3 py-1.5 font-semibold text-white">
          Daftar
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 text-sm">
      {user.role !== "public_user" && (
        <Link href={homeForRole(user.role)} className="font-semibold underline">
          Dashboard
        </Link>
      )}
      <span>{user.nama}</span>
      <form action={logout}>
        <button type="submit" className="rounded border border-gray-700 px-3 py-1.5 font-semibold">
          Keluar
        </button>
      </form>
    </div>
  );
}
