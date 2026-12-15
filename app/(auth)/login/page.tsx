import { Suspense } from "react";
import { safeCallback } from "@/lib/session";
import { LoginForm } from "../login-form";
import { AuthCard } from "@/components/auth-card";
import { T } from "@/components/ui-preferences";

async function LoginContent({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const { callbackUrl } = await searchParams;
  return <LoginForm callbackUrl={safeCallback(callbackUrl) ?? ""} />;
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthCard icon="login" title={<T id="Masuk ke EduTrax" en="Sign in to EduTrax" />} intro={<T id="Masuk untuk melapor kendala, mengonfirmasi laporan, atau mengelola audit." en="Sign in to report barriers, confirm reports, or manage audits." />}>
        <Suspense fallback={<p><T id="Memuat..." en="Loading..." /></p>}>
          <LoginContent searchParams={searchParams as Promise<{ callbackUrl?: string }>} />
        </Suspense>
    </AuthCard>
  );
}
