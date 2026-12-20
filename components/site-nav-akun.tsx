import { SiteNav } from "@/components/site-nav";
import { penggunaSaatIni } from "@/lib/auth";

/** Membaca sesi (cookie) lalu merender navigasi. Wajib di dalam <Suspense>. */
export async function SiteNavAkun() {
  const pengguna = await penggunaSaatIni();
  return (
    <SiteNav akun={pengguna ? { nama: pengguna.nama, peran: pengguna.peran } : null} />
  );
}
