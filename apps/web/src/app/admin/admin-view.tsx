"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { MetallicPaint } from "@/components/MetallicPaint";
import { SessionGate } from "@/components/session-gate";
import { StatusBadge } from "@/components/status-badge";
import { ApiError } from "@/lib/api";
import { fetchAdminAuditors } from "@/lib/auditors";
import { fetchAdminAudits } from "@/lib/audits";
import { formatDate } from "@/lib/format";
import { fetchReportStatusCounts } from "@/lib/moderation";
import { REPORT_STATUS_ORDER } from "@/lib/report-status";
import type {
  AdminAuditor,
  AdminAuditsOverview,
  ReportStatus,
  SessionResponse,
} from "@/lib/types";

type DashboardState = "loading" | "error" | "ready";

function AdminDashboard({ session }: { session: SessionResponse }) {
  const [state, setState] = useState<DashboardState>("loading");
  const [overview, setOverview] = useState<AdminAuditsOverview | null>(null);
  const [pendingAuditors, setPendingAuditors] = useState<AdminAuditor[]>([]);
  const [statusCounts, setStatusCounts] = useState<Record<
    ReportStatus,
    number
  > | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      fetchAdminAudits(),
      fetchAdminAuditors("pending"),
      fetchReportStatusCounts(),
    ])
      .then(([auditsOverview, auditors, counts]) => {
        if (cancelled) {
          return;
        }
        setOverview(auditsOverview);
        setPendingAuditors(auditors);
        setStatusCounts(counts);
        setState("ready");
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : "Ringkasan admin gagal dimuat. Periksa koneksi lalu coba lagi.",
        );
        setState("error");
      });

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  function retry() {
    setState("loading");
    setErrorMessage("");
    setAttempt((value) => value + 1);
  }

  const queue = overview?.queue ?? [];
  const waitingMonitor =
    overview?.audits.filter(
      (audit) => audit.report.status === "pending_monitor",
    ).length ?? 0;
  const needsRevision =
    overview?.audits.filter(
      (audit) => audit.report.status === "revision_required",
    ).length ?? 0;
  const totalReports = statusCounts
    ? REPORT_STATUS_ORDER.reduce(
        (sum, status) => sum + (statusCounts[status] ?? 0),
        0,
      )
    : 0;
  const maxStatusCount = statusCounts
    ? Math.max(1, ...REPORT_STATUS_ORDER.map((status) => statusCounts[status] ?? 0))
    : 1;

  return (
    <AdminLayout
      active="ringkasan"
      kicker="Panel admin"
      title="Ringkasan"
      description="Pantau laporan masuk, verifikasi auditor, dan antrean penugasan audit Kota Balikpapan."
      email={session.user.email}
    >
      {state === "loading" && (
        <p role="status" className="text-muted">
          Memuat ringkasan admin...
        </p>
      )}

      {state === "error" && (
        <div className="space-y-4">
          <p className="alert alert-error" role="alert">
            {errorMessage ||
              "Ringkasan admin gagal dimuat. Periksa koneksi lalu coba lagi."}
          </p>
          <button type="button" className="btn-secondary" onClick={retry}>
            Coba lagi
          </button>
        </div>
      )}

      {state === "ready" && overview && statusCounts && (
        <>
          <section
            aria-label="Ringkasan angka penting"
            className="paint-surface paint-surface--summary rounded-xl p-7 sm:p-8"
          >
            <MetallicPaint variant="short" />
            <div className="flex flex-wrap items-center gap-x-12 gap-y-6">
              <div className="flex min-w-0 flex-[1_1_340px] items-center gap-6">
                <span className="text-[5.75rem] leading-[0.85] font-extrabold tracking-[-0.05em] text-score tabular-nums">
                  {queue.length}
                </span>
                <p className="max-w-[16ch] text-[1.25rem] leading-[1.35] font-bold text-on-paint">
                  laporan belum punya auditor
                </p>
              </div>
              <dl className="grid min-w-0 flex-[1_1_320px] grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-[1rem] text-on-paint">
                <dt className="text-right text-[1.25rem] leading-tight font-extrabold tabular-nums">
                  {pendingAuditors.length}
                </dt>
                <dd>auditor menunggu verifikasi</dd>
                <dt className="text-right text-[1.25rem] leading-tight font-extrabold tabular-nums">
                  {waitingMonitor}
                </dt>
                <dd>audit menunggu keputusan monitor</dd>
                <dt className="text-right text-[1.25rem] leading-tight font-extrabold tabular-nums">
                  {needsRevision}
                </dt>
                <dd>audit sedang direvisi</dd>
              </dl>
            </div>
          </section>

          <section aria-labelledby="antrean-penugasan" className="mt-10">
            <h2
              id="antrean-penugasan"
              className="text-[1.375rem] leading-tight font-extrabold tracking-[-0.02em]"
            >
              Antrean penugasan
            </h2>
            <p className="mt-1.5 text-muted">
              Dukungan terbanyak dulu, lalu yang paling lama menunggu.
            </p>

            {queue.length === 0 ? (
              <div className="surface-panel mt-4 p-6">
                <p className="font-semibold">
                  Tidak ada laporan yang menunggu penugasan auditor.
                </p>
                <p className="mt-1 text-sm leading-6 text-muted">
                  Laporan berstatus Terkirim akan muncul di antrean ini.
                </p>
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-surface">
                <table className="w-full min-w-[760px] border-separate border-spacing-0 text-left text-[0.9375rem]">
                  <thead>
                    <tr>
                      <th
                        scope="col"
                        className="w-[36%] border-b-2 border-text px-4 py-3 text-sm font-bold text-muted"
                      >
                        Laporan
                      </th>
                      <th
                        scope="col"
                        className="w-[22%] border-b-2 border-text px-4 py-3 text-sm font-bold text-muted"
                      >
                        Institusi
                      </th>
                      <th
                        scope="col"
                        className="w-[12%] border-b-2 border-text px-4 py-3 text-right text-sm font-bold text-muted"
                      >
                        Dukungan
                      </th>
                      <th
                        scope="col"
                        className="w-[15%] border-b-2 border-text px-4 py-3 text-sm font-bold text-muted"
                      >
                        Diajukan
                      </th>
                      <th
                        scope="col"
                        className="w-[15%] border-b-2 border-text px-4 py-3 text-sm font-bold text-muted"
                      >
                        Aksi
                      </th>
                    </tr>
                  </thead>
                  <tbody className="[&>tr:last-child>*]:border-b-0">
                    {queue.map((item) => (
                      <tr key={item.id}>
                        <th
                          scope="row"
                          className="border-b border-line px-4 py-3.5 align-middle font-bold"
                        >
                          {item.description}
                        </th>
                        <td className="border-b border-line px-4 py-3.5 align-middle">
                          {item.institution.name}
                        </td>
                        <td className="border-b border-line px-4 py-3.5 text-right align-middle font-bold tabular-nums">
                          {item.upvoteCount}
                        </td>
                        <td className="border-b border-line px-4 py-3.5 align-middle whitespace-nowrap text-muted">
                          {formatDate(item.createdAt) ?? "Tanggal tidak tersedia"}
                        </td>
                        <td className="border-b border-line px-4 py-3.5 align-middle">
                          <Link
                            href="/admin/penugasan"
                            className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
                          >
                            Tugaskan
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section aria-labelledby="status-laporan" className="mt-10">
            <h2
              id="status-laporan"
              className="text-[1.375rem] leading-tight font-extrabold tracking-[-0.02em]"
            >
              {totalReports} laporan menurut status
            </h2>
            <ul className="mt-5 grid max-w-[760px] gap-3">
              {REPORT_STATUS_ORDER.map((status) => {
                const count = statusCounts[status] ?? 0;
                const width = `${(count / maxStatusCount) * 100}%`;
                return (
                  <li
                    key={status}
                    className="grid grid-cols-[168px_minmax(0,1fr)_28px] items-center gap-3"
                  >
                    <span className="min-w-0">
                      <StatusBadge status={status} />
                    </span>
                    <span
                      aria-hidden="true"
                      className="block h-2.5 overflow-hidden rounded-full bg-track"
                    >
                      <span
                        className="block h-full rounded-full bg-primary"
                        style={{ width }}
                      />
                    </span>
                    <span className="text-right font-bold tabular-nums">
                      {count}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      )}
    </AdminLayout>
  );
}

export function AdminView() {
  return (
    <SessionGate allow="admin">
      {(session) => <AdminDashboard session={session} />}
    </SessionGate>
  );
}
