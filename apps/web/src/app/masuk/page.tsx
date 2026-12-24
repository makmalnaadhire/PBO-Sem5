import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLayout } from "@/components/auth-layout";
import { LedgerList } from "@/components/ledger-list";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Masuk",
};

export default function MasukPage() {
  return (
    <AuthLayout
      kicker="Akun EduTrax"
      title="Masuk ke ruang kerja Anda."
      description="Satu pintu masuk untuk pengguna dan auditor yang terlibat dalam aksesibilitas Kota Balikpapan. Setelah login, akun diarahkan ke ruang yang sesuai."
      aside={
        <div>
          <LedgerList
            items={[
              {
                title: "Pengguna",
                description:
                  "Diarahkan ke area akun untuk melanjutkan aktivitas pengguna.",
              },
              {
                title: "Auditor",
                description:
                  "Auditor aktif masuk ke area auditor. Auditor pending atau ditolak masuk ke halaman status.",
              },
            ]}
          />
          <p className="mt-4 text-sm leading-6 text-muted">
            Tujuan setelah login hanya diterima jika berupa halaman internal
            EduTrax.
          </p>
        </div>
      }
    >
      <Suspense
        fallback={
          <p role="status" className="text-muted">
            Memuat formulir masuk...
          </p>
        }
      >
        <LoginForm />
      </Suspense>
    </AuthLayout>
  );
}
