"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { SessionGate } from "@/components/session-gate";
import { ApiError } from "@/lib/api";
import { fetchAdminInstitution } from "@/lib/institutions";
import type { InstitutionAdmin } from "@/lib/types";
import { InstitutionForm } from "../institution-form";

export function EditInstitutionView({
  institutionId,
}: {
  institutionId: string;
}) {
  const [state, setState] = useState<
    "loading" | "error" | "not-found" | "ready"
  >("loading");
  const [institution, setInstitution] = useState<InstitutionAdmin | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchAdminInstitution(institutionId)
      .then((data) => {
        if (cancelled) {
          return;
        }
        setInstitution(data);
        setState("ready");
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        if (
          error instanceof ApiError &&
          (error.status === 404 || error.status === 400)
        ) {
          setState("not-found");
          return;
        }
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : "Data institusi gagal dimuat. Periksa koneksi lalu coba lagi.",
        );
        setState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [institutionId, attempt]);

  return (
    <SessionGate allow="admin">
      {(session) => (
        <AdminLayout
          active="institusi"
          kicker="Master institusi Kota Balikpapan"
          title="Ubah institusi"
          description="Perbarui identitas, lokasi, deskripsi, atau status institusi publik di Kota Balikpapan tanpa menghapus data historis."
          email={session.user.email}
        >
          {state === "loading" && (
            <p role="status" className="text-muted">
              Memuat data institusi...
            </p>
          )}

          {state === "not-found" && (
            <div className="space-y-4">
              <p className="alert alert-error" role="alert">
                Institusi tidak ditemukan atau tautan tidak valid.
              </p>
              <Link href="/admin/institusi" className="btn-secondary">
                Kembali ke daftar institusi
              </Link>
            </div>
          )}

          {state === "error" && (
            <div className="space-y-4">
              <p className="alert alert-error" role="alert">
                {errorMessage}
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setErrorMessage("");
                    setState("loading");
                    setAttempt((value) => value + 1);
                  }}
                >
                  Coba lagi
                </button>
                <Link href="/admin/institusi" className="btn-secondary">
                  Kembali ke daftar
                </Link>
              </div>
            </div>
          )}

          {state === "ready" && institution && (
            <InstitutionForm mode="edit" institution={institution} />
          )}
        </AdminLayout>
      )}
    </SessionGate>
  );
}
