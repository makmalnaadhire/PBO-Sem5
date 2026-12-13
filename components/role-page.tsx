import { Suspense } from "react";
import type { Role } from "@/lib/session";
import { requireRole } from "@/lib/dal";

async function Guard({ roles, path, title }: { roles: Role[]; path: string; title: string }) {
  const user = await requireRole(roles, path);
  return (
    <>
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-2">Masuk sebagai {user.nama} ({user.role}). Konten tersedia pada fase berikutnya.</p>
    </>
  );
}

export function RolePage(props: { roles: Role[]; path: string; title: string }) {
  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <Suspense fallback={<p>Memuat...</p>}>
        <Guard {...props} />
      </Suspense>
    </main>
  );
}
