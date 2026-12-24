"use client";

import Link from "next/link";
import { LogoutButton } from "@/components/logout-button";
import { SessionGate } from "@/components/session-gate";
import { StatePill, type StatePillTone } from "@/components/state-pill";
import { formatDateTime } from "@/lib/format";
import type { AccountStatus } from "@/lib/types";

const STATUS_META: Record<
  AccountStatus,
  {
    label: string;
    tone: StatePillTone;
    explanation: string;
  }
> = {
  pending: {
    label: "Menunggu verifikasi",
    tone: "warning",
    explanation:
      "Admin sedang memeriksa dokumen kredensial Anda. Area auditor belum dapat dibuka sampai status akun berubah menjadi aktif.",
  },
  rejected: {
    label: "Pendaftaran ditolak",
    tone: "danger",
    explanation:
      "Pengajuan auditor Anda ditolak. Pelajari alasan di bawah ini lalu hubungi admin bila Anda ingin mengajukan ulang.",
  },
  active: {
    label: "Akun aktif",
    tone: "info",
    explanation:
      "Akun auditor Anda sudah aktif. Anda dapat membuka area auditor untuk melihat akun dan penugasan yang tersedia.",
  },
};

export function AuditorStatusView() {
  return (
    <SessionGate allow="auditor-any">
      {(session) => {
        const meta = STATUS_META[session.user.status];
        const profile = session.auditorProfile;
        const verified = formatDateTime(profile?.verifiedAt ?? null);

        return (
          <div>
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-6">
              <div>
                <p className="kicker">Status auditor</p>
                <h1 className="mt-2 font-serif text-4xl">
                  Status pengajuan auditor
                </h1>
                <p className="mt-2 text-sm text-muted">
                  Auditor aksesibilitas untuk institusi dan fasilitas publik
                  Kota Balikpapan.
                </p>
              </div>
              <LogoutButton />
            </div>

            <section aria-labelledby="status-ringkas" className="mt-8">
              <h2 id="status-ringkas" className="font-serif text-2xl">
                Pengajuan Anda
              </h2>
              <p className="mt-3">
                <StatePill tone={meta.tone}>{meta.label}</StatePill>
              </p>
              <p className="mt-4 max-w-prose text-lg leading-8">
                {meta.explanation}
              </p>

              {session.user.status === "rejected" && (
                <div className="alert alert-error mt-5 max-w-prose">
                  <p className="font-semibold">Alasan penolakan</p>
                  <p className="mt-1">
                    {profile?.rejectionReason ??
                      "Admin belum menuliskan alasan penolakan. Hubungi admin untuk klarifikasi."}
                  </p>
                </div>
              )}

              {session.user.status === "active" && (
                <div className="mt-5">
                  <Link href="/auditor" className="btn-primary">
                    Buka area auditor
                  </Link>
                </div>
              )}
            </section>

            <section aria-labelledby="detail-pengajuan" className="mt-8">
              <h2 id="detail-pengajuan" className="font-serif text-2xl">
                Detail pengajuan
              </h2>
              <dl className="mt-4 divide-y divide-line border-t border-line">
                <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
                  <dt className="font-semibold">Nama lengkap</dt>
                  <dd>{session.user.fullName}</dd>
                </div>
                <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
                  <dt className="font-semibold">Email</dt>
                  <dd className="break-words">{session.user.email}</dd>
                </div>
                <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
                  <dt className="font-semibold">Instansi asal</dt>
                  <dd>
                    {profile?.homeInstitutionName ?? "Auditor independen"}
                  </dd>
                </div>
                <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
                  <dt className="font-semibold">Status</dt>
                  <dd>{meta.label}</dd>
                </div>
                {verified && (
                  <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
                    <dt className="font-semibold">Diperbarui pada</dt>
                    <dd>{verified} WITA</dd>
                  </div>
                )}
                <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
                  <dt className="font-semibold">Dokumen kredensial</dt>
                  <dd>Sudah diunggah dan disimpan secara privat.</dd>
                </div>
              </dl>
            </section>
          </div>
        );
      }}
    </SessionGate>
  );
}
