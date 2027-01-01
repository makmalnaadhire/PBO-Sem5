"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SessionGate } from "@/components/session-gate";
import { UserLayout } from "@/components/user-layout";
import { StatusBadge } from "@/components/status-badge";
import { ApiError } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { fetchUserReports } from "@/lib/reports";
import { REPORT_STATUS_MEANING } from "@/lib/report-status";
import type { ReportStatus, UserReportListItem } from "@/lib/types";

const FINISHED_STATUSES: ReportStatus[] = ["published", "rejected", "archived"];

function summarizeReports(reports: UserReportListItem[]): string {
  const count = (status: ReportStatus) =>
    reports.filter((report) => report.status === status).length;
  const inProgress = reports.filter(
    (report) => !FINISHED_STATUSES.includes(report.status),
  ).length;
  const parts = [
    [inProgress, "sedang diproses"],
    [count("published"), "sudah terbit"],
    [count("rejected"), "ditolak"],
    [count("archived"), "diarsipkan"],
  ] as const;
  const detail = parts
    .filter(([total]) => total > 0)
    .map(([total, label]) => `${total} ${label}`)
    .join(", ");
  return `${reports.length} laporan: ${detail}.`;
}

export function ReportListView() {
  return (
    <SessionGate allow="user">
      {() => (
        <UserLayout
          title="Laporan saya"
          action={
            <Link href="/lapor" className="btn-primary">
              Lapor kendala
            </Link>
          }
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
          <p className="text-muted">{summarizeReports(reports)}</p>
          <ol
            aria-label="Daftar laporan yang Anda kirim"
            className="mt-4 divide-y divide-line border-y border-line"
          >
            {reports.map((report, index) => {
              const updatedLabel = formatDateTime(report.updatedAt);
              return (
                <li
                  key={report.id}
                  className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-4 py-5 md:grid-cols-[auto_minmax(0,1fr)_17rem] md:gap-x-4 lg:grid-cols-[auto_minmax(0,1fr)_20rem]"
                >
                  <span
                    aria-hidden="true"
                    className="font-serif text-2xl leading-none text-accent tabular-nums"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0 md:pr-6">
                    <h2 className="font-serif text-xl leading-tight break-words">
                      {report.institution.name}
                    </h2>
                    <p className="mt-2 max-w-prose whitespace-pre-line leading-7">
                      {report.description}
                    </p>
                    <p className="mt-1 max-w-prose whitespace-pre-line text-sm leading-6 text-muted">
                      {report.locationDetail}
                    </p>
                  </div>
                  <div className="col-start-2 min-w-0 md:col-start-3 md:border-l md:border-line md:pl-5">
                    <StatusBadge status={report.status} />
                    <p className="mt-2 text-sm leading-6">
                      {REPORT_STATUS_MEANING[report.status]}
                    </p>
                    <p className="mt-1 text-sm leading-6 text-muted">
                      {updatedLabel && <>Diperbarui {updatedLabel} WITA. </>}
                      {report.upvoteCount} dukungan.
                    </p>
                    <Link
                      href={`/laporan-saya/${report.id}`}
                      className="btn-secondary btn-small mt-3"
                      aria-label={`Lihat detail laporan ${report.institution.name}`}
                    >
                      Lihat detail
                    </Link>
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
