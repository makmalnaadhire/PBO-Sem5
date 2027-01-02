import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLayout } from "@/components/auth-layout";
import { LedgerList } from "@/components/ledger-list";
import { AuditorRegisterForm } from "./auditor-register-form";

export const metadata: Metadata = {
  title: "Daftar Auditor",
};

export default function DaftarAuditorPage() {
  return (
    <AuthLayout
      kicker="Pendaftaran auditor"
      title="Ajukan diri sebagai auditor aksesibilitas di Kota Balikpapan."
      description="Auditor memeriksa laporan kendala aksesibilitas pada institusi dan fasilitas publik Kota Balikpapan, lalu melaksanakan audit empat tahap. Admin memverifikasi setiap pengajuan sebelum akun aktif."
      aside={
        <div>
          <LedgerList
            items={[
              {
                title: "Identitas akun",
                description:
                  "Nama lengkap, email, dan kata sandi minimal 8 karakter.",
              },
              {
                title: "Instansi asal",
                description:
                  "Opsional. Kosongkan jika Anda auditor independen.",
              },
              {
                title: "Dokumen kredensial",
                description:
                  "Sampai 3 berkas PDF, JPEG, PNG, atau WebP, masing-masing maksimal 5 MB. Disimpan privat untuk verifikasi admin.",
              },
              {
                title: "Status awal",
                description:
                  "Pengajuan berstatus pending sampai admin mengaktifkan atau menolaknya.",
              },
            ]}
          />
        </div>
      }
    >
      <Suspense
        fallback={
          <p role="status" className="text-muted">
            Memuat formulir auditor...
          </p>
        }
      >
        <AuditorRegisterForm />
      </Suspense>
    </AuthLayout>
  );
}
