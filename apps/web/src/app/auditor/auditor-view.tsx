"use client";

import Link from "next/link";
import { AuditorLayout } from "@/components/auditor-layout";
import { SessionGate } from "@/components/session-gate";
import { formatDateTime } from "@/lib/format";

export function AuditorView() {
  return (
    <SessionGate allow="auditor-active">
      {(session) => {
        const verified = formatDateTime(
          session.auditorProfile?.verifiedAt ?? null,
        );

        return (
          <AuditorLayout
            active="ringkasan"
            kicker="Area auditor"
            title={`Halo, ${session.user.fullName}`}
            description="Ringkasan akun auditor aktif. Buka daftar tugas untuk menjalankan penugasan atau baca master audit aktif untuk melihat zona, indikator, dan bobot yang berlaku."
            email={session.user.email}
          >
            <section
              aria-labelledby="detail-auditor"
              className="surface-panel max-w-3xl p-5 sm:p-6"
            >
              <h2 id="detail-auditor" className="font-serif text-2xl">
                Profil auditor
              </h2>
              <dl className="mt-4 divide-y divide-line border-t border-line">
                <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
                  <dt className="font-semibold">Email</dt>
                  <dd className="break-words">{session.user.email}</dd>
                </div>
                <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
                  <dt className="font-semibold">Instansi asal</dt>
                  <dd>
                    {session.auditorProfile?.homeInstitutionName ??
                      "Auditor independen"}
                  </dd>
                </div>
                <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
                  <dt className="font-semibold">Status akun</dt>
                  <dd>Aktif</dd>
                </div>
                <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
                  <dt className="font-semibold">Diverifikasi pada</dt>
                  <dd>
                    {verified ? `${verified} WITA` : "Belum tercatat"}
                  </dd>
                </div>
              </dl>
            </section>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/auditor/tugas" className="btn-primary">
                Buka tugas audit
              </Link>
              <Link href="/auditor/master-audit" className="btn-secondary">
                Lihat master audit aktif
              </Link>
            </div>
          </AuditorLayout>
        );
      }}
    </SessionGate>
  );
}
