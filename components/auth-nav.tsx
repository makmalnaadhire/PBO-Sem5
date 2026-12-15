import { getCurrentUser } from "@/lib/dal";
import { homeForRole } from "@/lib/session";
import { HeaderNav, type NavItem } from "./header-nav";

/**
 * Membaca sesi (harus di dalam <Suspense>) lalu menyerahkan daftar tautan per role ke HeaderNav.
 * Daftar tautan per role sama seperti sebelumnya:
 * - public_user: Gedung Tersimpan, Laporan Saya;
 * - auditor / super_admin: Dashboard (sesuai role);
 * - guest: tidak ada tautan, hanya Masuk dan Daftar.
 */
export async function AuthNav() {
  const user = await getCurrentUser();

  if (!user) return <HeaderNav items={[]} account={null} />;

  const items: NavItem[] =
    user.role === "public_user"
      ? [
          { href: "/saved", id: "Gedung Tersimpan", en: "Saved Buildings", icon: "bookmark" },
          { href: "/my-reports", id: "Laporan Saya", en: "My Reports", icon: "report" },
        ]
      : [{ href: homeForRole(user.role), id: "Dashboard", en: "Dashboard", icon: "editDocument" }];

  return <HeaderNav items={items} account={{ nama: user.nama, email: user.email, role: user.role }} />;
}
