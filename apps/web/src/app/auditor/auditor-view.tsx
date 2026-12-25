"use client";

import Link from "next/link";
import { AuditorLayout } from "@/components/auditor-layout";
import { LedgerList } from "@/components/ledger-list";
import { SessionGate } from "@/components/session-gate";
import { formatDateTime } from "@/lib/format";

const AUDIT_FLOW = [
  {
    title: "Tinjau bukti laporan",
    description: "Periksa foto dan lokasi dari warga sebelum memulai audit.",
  },
  {
    title: "Isi empat tahap audit",
    description:
      "Beri nilai 0 sampai 100 dan tulis temuan untuk setiap indikator.",
  },
  {
    title: "Konfirmasi penerbitan",
    description:
      "Skor baru tampil di direktori setelah dikonfirmasi. Jika Anda terafiliasi dengan institusinya, monitor harus menyetujui dulu.",
  },
];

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
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-14">
              <div className="min-w-0">
                <section
                  aria-labelledby="detail-auditor"
                  className="surface-panel p-5 sm:p-6"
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
              </div>

              <section aria-labelledby="alur-audit" className="min-w-0">
                <h2 id="alur-audit" className="mb-4 text-2xl">
                  Alur audit
                </h2>
                <LedgerList items={AUDIT_FLOW} />
              </section>
            </div>
          </AuditorLayout>
        );
      }}
    </SessionGate>
  );
}
