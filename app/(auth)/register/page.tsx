import { Suspense } from "react";
import { safeCallback } from "@/lib/session";
import { RegisterForm } from "../register-form";
import { AuthCard } from "@/components/auth-card";
import { T } from "@/components/ui-preferences";

async function RegisterContent({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const { callbackUrl } = await searchParams;
  return <RegisterForm callbackUrl={safeCallback(callbackUrl) ?? ""} />;
}

export default function RegisterPage({ searchParams }: PageProps<"/register">) {
  return (
    <AuthCard icon="person" title={<T id="Daftar Akun EduTrax" en="Create an EduTrax Account" />} intro={<T id="Pengguna umum langsung aktif. Akun auditor menunggu persetujuan Super Admin." en="Public users are active immediately. Auditor accounts await Super Admin approval." />}>
        <Suspense fallback={<p><T id="Memuat..." en="Loading..." /></p>}>
          <RegisterContent searchParams={searchParams as Promise<{ callbackUrl?: string }>} />
        </Suspense>
    </AuthCard>
  );
}
