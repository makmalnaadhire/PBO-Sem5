import { BilahAuditor } from "@/components/bilah-auditor";
import { SiteNav } from "@/components/site-nav";
import { penggunaSaatIni } from "@/lib/auth";
import { PERAN_AUDIT } from "@/lib/peran";

/** Membaca sesi (cookie) lalu merender navigasi. Wajib di dalam <Suspense>. */
export async function SiteNavAkun() {
  const pengguna = await penggunaSaatIni();
  return (
    <SiteNav akun={pengguna ? { nama: pengguna.nama, peran: pengguna.peran } : null} />
  );
}

/** Bilah "Menu auditor" di bawah header; kosong untuk selain auditor/admin. Wajib di dalam <Suspense>. */
export async function BilahAuditorAkun() {
  const pengguna = await penggunaSaatIni();
  if (!pengguna || !PERAN_AUDIT.includes(pengguna.peran)) return null;
  return <BilahAuditor />;
}
