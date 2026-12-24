"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SessionGate } from "@/components/session-gate";
import { UserLayout } from "@/components/user-layout";
import { StatusBadge } from "@/components/status-badge";
import { ApiError } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { fetchUserReports } from "@/lib/reports";
import type { UserReportListItem } from "@/lib/types";

export function ReportListView() {
  return (
    <SessionGate allow="user">
      {(session) => (
        <UserLayout
          active="laporan"
          kicker="Pantau status laporan"
          title="Laporan saya"
          description="Daftar laporan kendala yang Anda kirim ke institusi di Kota Balikpapan, lengkap dengan status terkini dan tanggal pembaruan. Urutan mengikuti laporan yang paling baru diperbarui."
          email={session.user.email}
        >
          <ReportListContent />
        </UserLayout>
      )}
    </SessionGate>
  );
}

function ReportListContent() {
  const [reports, setReports] = useState<UserReportListItem[] | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "error" | "ready">(
    "loading",
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchUserReports()
      .then((data) => {
        if (cancelled) {
          return;
        }
        setReports(data);
        setLoadState("ready");
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : "Daftar laporan gagal dimuat. Periksa koneksi lalu coba lagi.",
        );
        setLoadState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  return (
    <>
      {loadState === "loading" && (
        <p role="status" className="text-muted">
          Memuat laporan Anda...
        </p>
      )}

      {loadState === "error" && (
        <div className="space-y-4">
          <p className="alert alert-error" role="alert">
            {errorMessage}
          </p>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setErrorMessage("");
              setLoadState("loading");
              setAttempt((value) => value + 1);
            }}
          >
            Coba lagi
          </button>
        </div>
      )}

      {loadState === "ready" && reports && reports.length === 0 && (
        <div className="surface-panel max-w-prose p-5">
          <p className="font-semibold">Belum ada laporan yang Anda kirim.</p>
          <p className="mt-1 text-sm leading-6 text-muted">
            Laporan kendala aksesibilitas yang Anda kirim lewat formulir lapor
            akan tampil di halaman ini beserta status terkininya.
          </p>
          <Link href="/lapor" className="btn-primary mt-4">
            Laporkan kendala
          </Link>
        </div>
      )}

      {loadState === "ready" && reports && reports.length > 0 && (
        <div>
          <p className="text-sm text-muted">
            Menampilkan {reports.length} laporan.
          </p>
          <ol
            aria-label="Daftar laporan yang Anda kirim"
            className="mt-4 divide-y divide-line border-y border-line"
          >
            {reports.map((report, index) => {
              const updatedLabel = formatDateTime(report.updatedAt);
              return (
                <li
                  key={report.id}
                  className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-4"
                >
                  <span
                    aria-hidden="true"
                    className="font-serif text-2xl leading-none text-accent tabular-nums"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={report.status} />
                      {updatedLabel && (
                        <span className="text-sm text-muted">
                          Diperbarui {updatedLabel} WITA
                        </span>
                      )}
                    </div>
                    <h2 className="mt-2 font-serif text-xl break-words">
                      {report.institution.name}
                    </h2>
                    <p className="mt-2 max-w-prose whitespace-pre-line leading-7">
                      {report.description}
                    </p>
                    <p className="mt-1 max-w-prose whitespace-pre-line text-sm leading-6 text-muted">
                      {report.locationDetail}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                      <span className="text-sm text-muted">
                        {report.upvoteCount} dukungan
                      </span>
                      <Link
                        href={`/laporan-saya/${report.id}`}
                        className="btn-secondary btn-small"
                        aria-label={`Lihat detail laporan ${report.institution.name}`}
                      >
                        Lihat detail
                      </Link>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </>
  );
}
