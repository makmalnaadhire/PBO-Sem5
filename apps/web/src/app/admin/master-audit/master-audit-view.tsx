"use client";

import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { SessionGate } from "@/components/session-gate";
import { ApiError } from "@/lib/api";
import { fetchAdminMasterAudit } from "@/lib/master-audit";
import type { MasterAuditOverview } from "@/lib/types";
import { TemplateEditor } from "./template-editor";
import { ZoneEditor } from "./zone-editor";

function structureKey(overview: MasterAuditOverview): string {
  const zones = overview.zones
    .map(
      (zone) =>
        `${zone.id}:${zone.isActive}:${zone.name}:${zone.sortOrder}:${zone.updatedAt}:${zone.indicators
          .map(
            (indicator) =>
              `${indicator.id}:${indicator.isActive}:${indicator.name}:${indicator.sortOrder}:${indicator.updatedAt}`,
          )
          .join(",")}`,
    )
    .join("|");
  return `${overview.activeVersion?.id ?? "no-active"}::${zones}`;
}

export function MasterAuditView() {
  const [overview, setOverview] = useState<MasterAuditOverview | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "error" | "ready">(
    "loading",
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchAdminMasterAudit()
      .then((data) => {
        if (cancelled) {
          return;
        }
        setOverview(data);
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

  function handleChanged(nextNotice: string) {
    setNotice(nextNotice);
    setErrorMessage("");
    setAttempt((value) => value + 1);
  }

  return (
    <SessionGate allow="admin">
      {(session) => (
        <AdminLayout
          active="master-audit"
          kicker="Master audit Kota Balikpapan"
          title="Zona, indikator, dan bobot"
          description="Atur kerangka penilaian audit. Versi template yang diterbitkan menjadi acuan audit baru; versi lama tetap tersimpan untuk audit yang sudah berjalan dan snapshot publik."
          email={session.user.email}
        >
          {notice && (
            <p className="alert alert-success mb-5" role="status">
              {notice}
            </p>
          )}

          {loadState === "loading" && (
            <p role="status" className="text-muted">
              Memuat master audit...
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

          {loadState === "ready" && overview && (
            <div className="space-y-10">
              <section
                aria-labelledby="master-zones-title"
                className="border-t border-line pt-8"
              >
                <h2 id="master-zones-title" className="font-serif text-2xl">
                  Zona dan indikator
                </h2>
                <p className="mt-2 max-w-prose text-muted">
                  Zona mengelompokkan indikator penilaian. Nonaktifkan zona atau
                  indikator tanpa menghapus data historis; hanya zona dan
                  indikator aktif yang masuk template baru.
                </p>
                <ZoneEditor zones={overview.zones} onChanged={handleChanged} />
              </section>

              <section
                aria-labelledby="master-template-title"
                className="border-t border-line pt-8"
              >
                <h2 id="master-template-title" className="font-serif text-2xl">
                  Template checklist dan bobot
                </h2>
                <p className="mt-2 max-w-prose text-muted">
                  Susun bobot indikator lalu simpan draft atau terbitkan versi.
                  Versi yang sudah diterbitkan tidak berubah saat master
                  diperbarui.
                </p>
                <TemplateEditor
                  key={structureKey(overview)}
                  overview={overview}
                  onChanged={handleChanged}
                />
              </section>
            </div>
          )}
        </AdminLayout>
      )}
    </SessionGate>
  );
}
