"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AuditorLayout } from "@/components/auditor-layout";
import { ScoreTape } from "@/components/ScoreTape";
import { SessionGate } from "@/components/session-gate";
import { StatePill } from "@/components/state-pill";
import { StatusBadge } from "@/components/status-badge";
import { ApiError } from "@/lib/api";
import { fetchAuditorTasks } from "@/lib/audits";
import { formatDateTime } from "@/lib/format";
import { formatScoreValue, scoreCategory } from "@/lib/score";
import type { AuditorTaskSummary } from "@/lib/types";

export function AuditorTaskListView() {
  return (
    <SessionGate allow="auditor-active">
      {(session) => (
        <AuditorLayout
          active="tugas"
          kicker="Area auditor"
          title="Tugas audit"
          description="Daftar penugasan audit dari admin untuk laporan masyarakat Kota Balikpapan. Hanya tugas yang ditugaskan kepada akun Anda yang tampil di halaman ini."
          email={session.user.email}
        >
          <AuditorTaskListContent />
        </AuditorLayout>
      )}
    </SessionGate>
  );
}

function AuditorTaskListContent() {
  const [tasks, setTasks] = useState<AuditorTaskSummary[] | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "error" | "ready">(
    "loading",
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchAuditorTasks()
      .then((data) => {
        if (cancelled) {
          return;
        }
        setTasks(data);
        setLoadState("ready");
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : "Daftar tugas gagal dimuat. Periksa koneksi lalu coba lagi.",
        );
        setLoadState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  return (
    <div>
      {loadState === "loading" && (
        <p role="status" className="text-muted">
          Memuat tugas audit...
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

      {loadState === "ready" && tasks && (
        <div>
          {tasks.length === 0 ? (
            <div className="surface-panel p-5 sm:p-6">
              <p className="font-semibold">
                Belum ada tugas audit untuk akun Anda.
              </p>
              <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
                Penugasan dibuat admin dari laporan masyarakat yang menunggu
                audit. Jika admin baru saja menugaskan laporan, muat ulang
                halaman ini untuk melihat tugas terbaru.
              </p>
              <div className="mt-4">
                <Link
                  href="/auditor/master-audit"
                  className="btn-secondary"
                >
                  Lihat master audit aktif
                </Link>
              </div>
            </div>
          ) : (
            <>
              <p role="status" className="text-sm text-muted">
                {tasks.length} tugas aktif ditemukan.
              </p>
              <div className="surface-panel mt-4 overflow-hidden">
                <ol
                  aria-label="Daftar tugas audit"
                  className="divide-y divide-line"
                >
                  {tasks.map((task, index) => {
                    const assignedAt = formatDateTime(task.createdAt);
                    const roleLabel =
                      task.role === "lead" ? "Lead" : "Monitor";

                    return (
                      <li key={task.id} className="p-5 sm:p-6">
                        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start lg:gap-6">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                aria-hidden="true"
                                className="text-2xl leading-none font-extrabold text-primary tabular-nums"
                              >
                                {String(index + 1).padStart(2, "0")}
                              </span>
                              <StatePill tone="neutral">
                                Peran: {roleLabel}
                              </StatePill>
                              <StatusBadge status={task.reportStatus} />
                            </div>

                            <h2
                              id={`tugas-${task.id}-title`}
                              className="mt-2 text-xl font-extrabold tracking-[-0.02em] break-words"
                            >
                              {task.institution.name}
                            </h2>
                            <p className="mt-1 max-w-prose text-sm leading-6">
                              {task.reportDescription}
                            </p>

                            <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                              <div className="flex min-w-0 flex-wrap gap-x-1">
                                <dt className="text-muted">Lokasi:</dt>
                                <dd className="min-w-0 break-words">
                                  {task.reportLocation}
                                </dd>
                              </div>
                              <div className="flex gap-x-1">
                                <dt className="text-muted">Dukungan:</dt>
                                <dd className="tabular-nums">
                                  {task.upvoteCount}
                                </dd>
                              </div>
                              <div className="flex gap-x-1">
                                <dt className="text-muted">Ditugaskan:</dt>
                                <dd>
                                  {assignedAt
                                    ? `${assignedAt} WITA`
                                    : "Belum tercatat"}
                                </dd>
                              </div>
                              <div className="flex gap-x-1">
                                <dt className="text-muted">Monitor:</dt>
                                <dd>
                                  {task.monitorRequired
                                    ? "Wajib"
                                    : "Tidak wajib"}
                                </dd>
                              </div>
                              {task.revisionCount > 0 && (
                                <div className="flex gap-x-1">
                                  <dt className="text-muted">Revisi:</dt>
                                  <dd className="tabular-nums">
                                    {task.revisionCount}
                                  </dd>
                                </div>
                              )}
                            </dl>
                          </div>

                          <div className="flex flex-col items-start gap-3 lg:items-end">
                            {task.publishedScore !== null && (
                              <div className="w-full max-w-[190px]">
                                <div className="flex items-baseline gap-2">
                                  <span className="text-4xl leading-none font-extrabold tabular-nums">
                                    {formatScoreValue(task.publishedScore)}
                                  </span>
                                  <span className="text-sm text-muted">
                                    / 100
                                  </span>
                                </div>
                                <div className="mt-2">
                                  <ScoreTape
                                    score={task.publishedScore}
                                    height={20}
                                    compact
                                  />
                                </div>
                                <p className="mt-1 text-xs font-semibold text-muted">
                                  Kategori{" "}
                                  {scoreCategory(task.publishedScore).label}
                                </p>
                              </div>
                            )}
                            <Link
                              href={`/auditor/tugas/${task.id}`}
                              className="btn-secondary btn-small"
                            >
                              Buka tugas
                            </Link>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
