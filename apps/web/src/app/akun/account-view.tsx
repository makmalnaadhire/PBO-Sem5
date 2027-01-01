"use client";

import { SessionGate } from "@/components/session-gate";
import { UserLayout } from "@/components/user-layout";

export function AccountView() {
  return (
    <SessionGate allow="user">
      {(session) => (
        <UserLayout title="Profil">
          <dl className="max-w-prose divide-y divide-line border-y border-line">
            <div className="py-4">
              <dt className="text-sm text-muted">Nama</dt>
              <dd className="mt-1 break-words">{session.user.fullName}</dd>
            </div>
            <div className="py-4">
              <dt className="text-sm text-muted">Email</dt>
              <dd className="mt-1 break-words">{session.user.email}</dd>
            </div>
          </dl>
        </UserLayout>
      )}
    </SessionGate>
  );
}
