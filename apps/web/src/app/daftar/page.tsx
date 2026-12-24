import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLayout } from "@/components/auth-layout";
import { LedgerList } from "@/components/ledger-list";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = {
  title: "Daftar Akun Pengguna",
};

export default function DaftarPage() {
  return (
    <AuthLayout
      kicker="Pendaftaran pengguna"
      title="Buat akun untuk ikut menjaga aksesibilitas Kota Balikpapan."
      description="Akun pengguna dipakai untuk melaporkan kendala aksesibilitas di institusi dan fasilitas publik Balikpapan, memberi dukungan, dan menyimpan institusi."
      aside={
        <div>
          <LedgerList
            items={[
              {
                title: "Identitas",
                description:
                  "Nama lengkap dan email aktif yang belum terdaftar di EduTrax.",
              },
              {
                title: "Kata sandi",
                description:
                  "Minimal 8 karakter. Gunakan kata sandi yang tidak mudah ditebak.",
              },
              {
                title: "Status akun",
                description:
                  "Akun pengguna langsung aktif. Verifikasi email belum tersedia pada versi ini.",
              },
            ]}
          />
          <p className="mt-4 text-sm leading-6 text-muted">
            Setelah akun dibuat, Anda langsung masuk ke area pengguna atau
            kembali ke halaman yang Anda tuju.
          </p>
        </div>
      }
    >
      <Suspense
        fallback={
          <p role="status" className="text-muted">
            Memuat formulir pendaftaran...
          </p>
        }
      >
        <RegisterForm />
      </Suspense>
    </AuthLayout>
  );
}
