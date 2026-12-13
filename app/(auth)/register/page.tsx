import { Suspense } from "react";
import { safeCallback } from "@/lib/session";
import { RegisterForm } from "../register-form";

async function RegisterContent({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const { callbackUrl } = await searchParams;
  return <RegisterForm callbackUrl={safeCallback(callbackUrl) ?? ""} />;
}

export default function RegisterPage({ searchParams }: PageProps<"/register">) {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-12">
      <h1 className="mb-6 text-2xl font-bold">Daftar Akun EduTrax</h1>
      <Suspense fallback={<p>Memuat...</p>}>
        <RegisterContent searchParams={searchParams as Promise<{ callbackUrl?: string }>} />
      </Suspense>
    </main>
  );
}
