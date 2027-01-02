"use client";

import { useEffect, useState } from "react";
import { AuditorLayout } from "@/components/auditor-layout";
import { SessionGate } from "@/components/session-gate";
import { StatePill } from "@/components/state-pill";
import { ApiError } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { fetchAuditorMasterAudit } from "@/lib/master-audit";
import { formatWeight } from "@/lib/master-audit-format";
import type { AuthUser, TemplateVersionDetail } from "@/lib/types";

export function AuditorMasterAuditView() {
  return (
    <SessionGate allow="auditor-active">
      {(session) => (
        <AuditorMasterAuditContent user={session.user} />
      )}
    </SessionGate>
  );
}

function AuditorMasterAuditContent({ user }: { user: AuthUser }) {
  const [template, setTemplate] = useState<TemplateVersionDetail | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "error" | "ready">(
    "loading",
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchAuditorMasterAudit()
      .then((data) => {
        if (cancelled) {
          return;
        }
        setTemplate(data);
        setLoadState("ready");
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : "Master audit gagal dimuat. Periksa koneksi lalu coba lagi.",
        );
        setLoadState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const activatedLabel = formatDateTime(template?.activatedAt ?? null);

  return (
    <AuditorLayout
      active="master-audit"
      kicker="Area auditor"
      title="Master audit aktif"
      description="Master zona, indikator, dan bobot yang berlaku untuk audit. Halaman ini hanya dapat dibaca di area auditor; perubahan dilakukan admin melalui versi template baru."
      user={user}
    >
      {loadState === "loading" && (
        <p role="status" className="text-muted">
          Memuat master audit aktif...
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

      {loadState === "ready" && !template && (
        <div className="surface-panel p-5">
          <p className="font-semibold">Belum ada template master audit aktif.</p>
          <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
            Admin perlu menerbitkan versi template agar auditor dapat membaca
            zona, indikator, dan bobot untuk audit baru.
          </p>
        </div>
      )}

      {loadState === "ready" && template && (
        <section aria-labelledby="auditor-template-title">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
            <div className="min-w-0">
              <p className="kicker">Versi template aktif</p>
              <h2
                id="auditor-template-title"
                className="mt-2 font-serif text-2xl"
              >
                Versi {template.versionNumber}
              </h2>
              <p className="mt-1 text-sm text-muted">
                {template.itemCount} indikator, total bobot{" "}
                {formatWeight(template.totalWeight)}
                {activatedLabel ? `, diaktifkan ${activatedLabel} WITA` : ""}.
              </p>
              {template.notes && (
                <p className="mt-3 max-w-prose text-sm leading-6">
                  {template.notes}
                </p>
              )}
            </div>
            <StatePill tone="neutral">Hanya baca</StatePill>
          </div>

          <p className="mt-4 max-w-prose text-muted">
            Master ini hanya dapat dibaca di area auditor. Perubahan dilakukan
            admin melalui versi template baru.
          </p>

          {template.items.length === 0 ? (
            <p className="mt-5 max-w-prose text-sm leading-6 text-muted">
              Versi aktif tidak memiliki indikator. Hubungi admin untuk
              menerbitkan versi template yang lengkap.
            </p>
          ) : (
            <ol
              aria-label="Indikator master audit aktif"
              className="mt-5 divide-y divide-line border-y border-line"
            >
              {template.items.map((item, index) => (
                <li
                  key={item.indicatorId}
                  className="grid gap-3 py-4 md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-4"
                >
                  <span
                    aria-hidden="true"
                    className="font-serif text-2xl leading-none text-accent tabular-nums"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold">{item.indicatorName}</p>
                    <p className="mt-0.5 text-sm text-muted">
                      {item.zoneName}, urutan {item.indicatorSortOrder}
                    </p>
                    {item.indicatorDescription && (
                      <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
                        {item.indicatorDescription}
                      </p>
                    )}
                  </div>
                  <div className="md:text-right">
                    <p className="font-semibold tabular-nums">
                      {formatWeight(item.weight)}
                    </p>
                    <p className="text-sm text-muted">Bobot</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}
    </AuditorLayout>
  );
}
