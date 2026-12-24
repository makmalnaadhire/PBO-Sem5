"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { Field, fieldDescribedBy } from "@/components/form-field";
import { SessionGate } from "@/components/session-gate";
import { StatusBadge } from "@/components/status-badge";
import { ApiError } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import {
  archiveModerationReport,
  fetchModerationReports,
} from "@/lib/moderation";
import type { ModerationReport, ReportStatus } from "@/lib/types";

const NON_ARCHIVED_STATUSES: ReportStatus[] = [
  "submitted",
  "assigned",
  "in_review",
  "in_audit",
  "pending_monitor",
  "revision_required",
  "published",
  "rejected",
];

const ELIGIBLE_STATUSES = new Set<ReportStatus>([
  "submitted",
  "assigned",
  "in_review",
  "in_audit",
  "pending_monitor",
  "revision_required",
]);

const STATUS_LABEL: Record<ReportStatus, string> = {
  submitted: "Terkirim",
  assigned: "Ditugaskan",
  in_review: "Tinjau bukti",
  in_audit: "Audit berjalan",
  pending_monitor: "Menunggu monitor",
  revision_required: "Perlu revisi",
  published: "Terbit",
  rejected: "Ditolak",
  archived: "Arsip",
};

const REASON_HINT =
  "Wajib diisi. Alasan disimpan untuk pelapor dan audit log.";

export function ModerationView() {
  const [reports, setReports] = useState<ModerationReport[] | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "error" | "ready">(
    "loading",
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ReportStatus>(
    "all",
  );
  const [archivingId, setArchivingId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchModerationReports()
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

  useEffect(() => {
    if (archivingId) {
      document.getElementById(`moderation-reason-${archivingId}`)?.focus();
    }
  }, [archivingId]);

  function openArchiveForm(report: ModerationReport) {
    if (archivingId === report.id) {
      setArchivingId(null);
      setReason("");
      setReasonError(null);
      setFormError(null);
      return;
    }
    setArchivingId(report.id);
    setReason("");
    setReasonError(null);
    setFormError(null);
    setNotice(null);
  }

  async function handleArchive(
    event: FormEvent<HTMLFormElement>,
    report: ModerationReport,
  ) {
    event.preventDefault();
    setFormError(null);

    const trimmed = reason.trim();
    if (trimmed === "") {
      setReasonError("Alasan moderasi wajib diisi.");
      document.getElementById(`moderation-reason-${report.id}`)?.focus();
      return;
    }
    if (trimmed.length > 1000) {
      setReasonError("Alasan moderasi maksimal 1000 karakter.");
      document.getElementById(`moderation-reason-${report.id}`)?.focus();
      return;
    }

    setReasonError(null);
    setBusyId(report.id);
    try {
      const result = await archiveModerationReport(report.id, trimmed);
      setReports((current) =>
        current
          ? current.filter((item) => item.id !== report.id)
          : current,
      );
      setArchivingId(null);
      setReason("");
      setNotice(
        `Laporan dari ${report.institution.name} diarsipkan. Status berubah dari ${STATUS_LABEL[result.moderationAction.previousStatus]} menjadi Arsip.`,
      );
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        setReasonError(error.fieldErrors.reason?.[0] ?? null);
        setFormError(
          error.fieldErrors.reason?.[0] ? null : error.message,
        );
      } else {
        setFormError(
          "Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.",
        );
      }
    } finally {
      setBusyId(null);
    }
  }

  const query = search.trim().toLowerCase();
  const filtered = (reports ?? []).filter((report) => {
    if (statusFilter !== "all" && report.status !== statusFilter) {
      return false;
    }
    if (!query) {
      return true;
    }
    return [
      report.institution.name,
      report.description,
      report.locationDetail,
      report.reporter.fullName,
      report.reporter.email,
    ].some((value) => value.toLowerCase().includes(query));
  });

  return (
    <SessionGate allow="admin">
      {(session) => (
        <AdminLayout
          active="moderasi"
          kicker="Moderasi laporan Kota Balikpapan"
          title="Moderasi laporan publik"
          description="Tinjau laporan sebelum terbit dan arsipkan laporan spam, duplikat, atau melanggar aturan dengan alasan wajib. Laporan berstatus Terbit dan Ditolak tidak dapat diarsipkan pada versi ini."
          email={session.user.email}
        >
          {notice && (
            <p className="alert alert-success mb-5" role="status">
              {notice}
            </p>
          )}

          {loadState === "loading" && (
            <p role="status" className="text-muted">
              Memuat laporan untuk moderasi...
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

          {loadState === "ready" && reports && (
            <div className="mt-8 space-y-6">
              {reports.length === 0 ? (
                <div className="surface-panel p-5">
                  <p className="font-semibold">
                    Belum ada laporan yang dapat dimoderasi.
                  </p>
                  <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
                    Laporan komunitas akan tampil di sini setelah pelapor
                    mengirim kendala. Laporan yang sudah berstatus Arsip tidak
                    ditampilkan di antrean moderasi.
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_14rem] sm:items-end">
                    <div>
                      <label htmlFor="moderation-search" className="field-label">
                        Cari laporan
                      </label>
                      <input
                        id="moderation-search"
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        className="input-control"
                        placeholder="Institusi, deskripsi, lokasi, atau pelapor"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="moderation-status-filter"
                        className="field-label"
                      >
                        Status laporan
                      </label>
                      <select
                        id="moderation-status-filter"
                        value={statusFilter}
                        onChange={(event) =>
                          setStatusFilter(
                            event.target.value as "all" | ReportStatus,
                          )
                        }
                        className="input-control"
                      >
                        <option value="all">Semua status aktif</option>
                        {NON_ARCHIVED_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {STATUS_LABEL[status]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {filtered.length === 0 ? (
                    <div className="surface-panel p-5">
                      <p className="font-semibold">
                        Tidak ada laporan yang cocok dengan filter.
                      </p>
                      <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
                        Ubah kata kunci atau status, atau hapus filter untuk
                        melihat semua laporan yang belum diarsipkan.
                      </p>
                      <button
                        type="button"
                        className="btn-secondary btn-small mt-4"
                        onClick={() => {
                          setSearch("");
                          setStatusFilter("all");
                        }}
                      >
                        Hapus filter
                      </button>
                    </div>
                  ) : (
                    <ul
                      aria-label="Daftar laporan untuk moderasi"
                      className="divide-y divide-line border-y border-line"
                    >
                      {filtered.map((report) => {
                        const canArchive = ELIGIBLE_STATUSES.has(report.status);
                        const createdLabel = formatDateTime(report.createdAt);
                        const reasonId = `moderation-reason-${report.id}`;
                        const isOpening = archivingId === report.id;
                        const isBusy = busyId === report.id;
                        return (
                          <li key={report.id} className="py-6">
                            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <StatusBadge status={report.status} />
                                  {createdLabel && (
                                    <span className="text-sm text-muted">
                                      {createdLabel} WITA
                                    </span>
                                  )}
                                </div>
                                <h3 className="mt-2 font-serif text-xl">
                                  {report.institution.name}
                                </h3>
                                <p className="mt-2 max-w-prose whitespace-pre-line leading-7">
                                  {report.description}
                                </p>
                                <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
                                  {report.locationDetail}
                                </p>
                                <p className="mt-3 text-sm leading-6 text-muted">
                                  Pelapor: {report.reporter.fullName} (
                                  {report.reporter.email}), {report.upvoteCount}{" "}
                                  dukungan
                                </p>
                              </div>
                              <div className="flex flex-wrap gap-2 lg:justify-end">
                                {canArchive ? (
                                  <button
                                    type="button"
                                    className="btn-secondary btn-small"
                                    onClick={() => openArchiveForm(report)}
                                    disabled={busyId !== null}
                                    aria-expanded={isOpening}
                                    aria-controls={`${reasonId}-form`}
                                  >
                                    {isOpening
                                      ? "Tutup formulir"
                                      : "Arsipkan laporan"}
                                  </button>
                                ) : (
                                  <p className="max-w-[16rem] text-sm leading-6 text-muted">
                                    Laporan berstatus{" "}
                                    {STATUS_LABEL[report.status]} tidak dapat
                                    diarsipkan pada versi ini.
                                  </p>
                                )}
                              </div>
                            </div>

                            {isOpening && (
                              <form
                                id={`${reasonId}-form`}
                                noValidate
                                onSubmit={(event) =>
                                  handleArchive(event, report)
                                }
                                aria-busy={isBusy}
                                className="surface-panel mt-5 p-5"
                              >
                                <p className="font-semibold">
                                  Arsipkan laporan dari{" "}
                                  {report.institution.name}
                                </p>
                                <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
                                  Status berubah dari{" "}
                                  {STATUS_LABEL[report.status]} menjadi Arsip.
                                  Laporan keluar dari antrean, feed publik, dan
                                  tugas auditor. Pemulihan tidak tersedia di
                                  versi ini.
                                </p>
                                <div className="mt-4">
                                  <Field
                                    id={reasonId}
                                    label="Alasan moderasi"
                                    error={reasonError ?? undefined}
                                    hint={REASON_HINT}
                                  >
                                    <textarea
                                      id={reasonId}
                                      name="reason"
                                      rows={3}
                                      required
                                      maxLength={1000}
                                      value={reason}
                                      disabled={isBusy}
                                      aria-invalid={Boolean(reasonError)}
                                      aria-describedby={fieldDescribedBy(
                                        reasonId,
                                        reasonError ?? undefined,
                                        REASON_HINT,
                                      )}
                                      onChange={(event) => {
                                        setReason(event.target.value);
                                        setReasonError(null);
                                        setFormError(null);
                                      }}
                                      className="input-control resize-y"
                                      placeholder="Contoh: laporan duplikat dari laporan lain"
                                    />
                                  </Field>
                                </div>
                                {formError && (
                                  <p className="alert alert-error mt-3" role="alert">
                                    {formError}
                                  </p>
                                )}
                                <div className="mt-4 flex flex-wrap gap-3">
                                  <button
                                    type="submit"
                                    className="btn-primary"
                                    disabled={busyId !== null}
                                  >
                                    {isBusy
                                      ? "Mengarsipkan..."
                                      : "Arsipkan laporan"}
                                  </button>
                                  <button
                                    type="button"
                                    className="btn-secondary"
                                    onClick={() => openArchiveForm(report)}
                                    disabled={busyId !== null}
                                  >
                                    Batal
                                  </button>
                                </div>
                              </form>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </>
              )}
            </div>
          )}
        </AdminLayout>
      )}
    </SessionGate>
  );
}
