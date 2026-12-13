import { Suspense } from "react";
import { safeCallback } from "@/lib/session";
import { LoginForm } from "../login-form";
import { T } from "@/components/ui-preferences";

async function LoginContent({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const { callbackUrl } = await searchParams;
  return <LoginForm callbackUrl={safeCallback(callbackUrl) ?? ""} />;
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-12">
      <h1 className="mb-6 text-2xl font-bold"><T id="Masuk ke EduTrax" en="Sign in to EduTrax" /></h1>
      <Suspense fallback={<p><T id="Memuat..." en="Loading..." /></p>}>
        <LoginContent searchParams={searchParams as Promise<{ callbackUrl?: string }>} />
      </Suspense>
    </main>
  );
}
