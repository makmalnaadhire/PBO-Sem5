"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { ExportButton } from "@/components/export-button";
import { Field, fieldDescribedBy } from "@/components/form-field";
import { SessionGate } from "@/components/session-gate";
import { ApiError } from "@/lib/api";
import { assignAudit, fetchAdminAudits } from "@/lib/audits";
import { StatusBadge } from "@/components/status-badge";
import { formatDateTime, formatScore } from "@/lib/format";
import type {
  AdminAuditsOverview,
  AuditAssignmentSummary,
  AuditOverviewQueueItem,
} from "@/lib/types";

function formatDateWithZone(value: string): string {
  const label = formatDateTime(value);
  return label ? `${label} WITA` : value;
}

interface AssignmentFormProps {
  overview: AdminAuditsOverview;
  row: AuditOverviewQueueItem;
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
  onAssigned: (
    audit: AuditAssignmentSummary,
    successNotice: string,
  ) => void;
  onCancel: () => void;
}

function AssignmentForm({
  overview,
  row,
  busy,
  onBusyChange,
  onAssigned,
  onCancel,
}: AssignmentFormProps) {
  const [leadId, setLeadId] = useState("");
  const [monitorId, setMonitorId] = useState("");
  const [leadError, setLeadError] = useState<string | null>(null);
  const [monitorError, setMonitorError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const leadSelectId = `assignment-lead-${row.id}`;
  const monitorSelectId = `assignment-monitor-${row.id}`;
  const formId = `assign-form-${row.id}`;

  useEffect(() => {
    document.getElementById(leadSelectId)?.focus();
  }, [leadSelectId]);

  const selectedLead =
    overview.auditors.find((auditor) => auditor.userId === leadId) ?? null;
  const selfAudit =
    selectedLead?.homeInstitution?.id === row.institution.id;
  const monitorCandidates = selfAudit
    ? overview.auditors.filter(
        (auditor) =>
          auditor.userId !== selectedLead?.userId &&
          auditor.homeInstitution?.id !== row.institution.id,
      )
    : [];

  const LEAD_HINT =
    "Pilih auditor aktif. Satu auditor dapat menerima banyak penugasan di institusi berbeda.";
  const MONITOR_HINT =
    "Wajib untuk self-audit. Auditor independen tanpa institusi asal dianggap eksternal.";

  function applyServerError(error: ApiError) {
    const leadField = error.fieldErrors.leadAuditorId?.[0];
    const monitorField = error.fieldErrors.monitorAuditorId?.[0];
    const reportField = error.fieldErrors.reportId?.[0];

    if (leadField) {
      setLeadError(leadField);
    } else if (error.code === "INVALID_LEAD_AUDITOR") {
      setLeadError("Pilih auditor aktif dari daftar.");
    }

    if (monitorField) {
      setMonitorError(monitorField);
    } else if (
      error.code === "INVALID_MONITOR_AUDITOR" ||
      error.code === "MONITOR_NOT_ALLOWED"
    ) {
      setMonitorError(
        "Pilih monitor auditor eksternal yang aktif dan berbeda dari lead.",
      );
    } else if (error.code === "MONITOR_REQUIRED") {
      setMonitorError("Pilih monitor eksternal untuk self-audit.");
    }

    const generalMessage =
      error.code === "MONITOR_REQUIRED" ||
      error.code === "MONITOR_NOT_ALLOWED" ||
      error.code.startsWith("INVALID_") ||
      error.code === "REPORT_NOT_ASSIGNABLE" ||
      error.code === "NO_ACTIVE_TEMPLATE" ||
      (!leadField && !monitorField && !reportField)
        ? error.message
        : null;

    if (reportField) {
      setFormError(reportField);
    } else if (generalMessage) {
      setFormError(generalMessage);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    let focusId: string | null = null;

    if (!leadId || !selectedLead) {
      setLeadError("Pilih lead auditor terlebih dahulu.");
      focusId = leadSelectId;
    } else {
      setLeadError(null);
    }

    if (selfAudit && !monitorId) {
      setMonitorError(
        monitorCandidates.length === 0
          ? "Belum ada auditor eksternal yang dapat dipilih sebagai monitor."
          : "Pilih monitor eksternal untuk self-audit.",
      );
      focusId = focusId ?? monitorSelectId;
    } else {
      setMonitorError(null);
    }

    if (focusId) {
      document.getElementById(focusId)?.focus();
      return;
    }

    onBusyChange(true);
    try {
      const result = await assignAudit({
        reportId: row.id,
        leadAuditorId: leadId,
        monitorAuditorId: selfAudit ? monitorId : null,
      });
      const monitorText = result.audit.monitorAuditor
        ? ` dengan monitor ${result.audit.monitorAuditor.fullName}`
        : " tanpa monitor";
      onAssigned(
        result.audit,
        `Laporan dari ${result.audit.institution.name} ditugaskan kepada ${result.audit.leadAuditor.fullName}${monitorText}. Penugasan tampil di daftar penugasan tersimpan.`,
      );
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        applyServerError(error);
      } else {
        setFormError(
          "Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.",
        );
      }
    } finally {
      onBusyChange(false);
    }
  }

  return (
    <form
      id={formId}
      noValidate
      onSubmit={handleSubmit}
      aria-busy={busy}
      className="surface-panel mt-5 p-5"
    >
      <p className="font-semibold">
        Tugaskan audit untuk {row.institution.name}
      </p>
      <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
        Lead auditor mengerjakan audit. Monitor eksternal diwajibkan bila lead
        terafiliasi dengan institusi yang diaudit.
      </p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field
          id={leadSelectId}
          label="Lead auditor"
          error={leadError ?? undefined}
          hint={LEAD_HINT}
        >
          <select
            id={leadSelectId}
            name="leadAuditorId"
            required
            value={leadId}
            disabled={busy}
            aria-invalid={Boolean(leadError)}
            aria-describedby={fieldDescribedBy(
              leadSelectId,
              leadError ?? undefined,
              LEAD_HINT,
            )}
            onChange={(event) => {
              setLeadId(event.target.value);
              setMonitorId("");
              setLeadError(null);
              setMonitorError(null);
              setFormError(null);
            }}
            className="input-control"
          >
            <option value="">Pilih lead auditor</option>
            {overview.auditors.map((auditor) => (
              <option key={auditor.userId} value={auditor.userId}>
                {`${auditor.fullName} (${
                  auditor.homeInstitution?.name ?? "Auditor independen"
                })`}
              </option>
            ))}
          </select>
        </Field>

        {selfAudit && (
          <Field
            id={monitorSelectId}
            label="Monitor eksternal"
            error={monitorError ?? undefined}
            hint={MONITOR_HINT}
          >
            <select
              id={monitorSelectId}
              name="monitorAuditorId"
              required
              value={monitorId}
              disabled={busy}
              aria-invalid={Boolean(monitorError)}
              aria-describedby={fieldDescribedBy(
                monitorSelectId,
                monitorError ?? undefined,
                MONITOR_HINT,
              )}
              onChange={(event) => {
                setMonitorId(event.target.value);
                setMonitorError(null);
                setFormError(null);
              }}
              className="input-control"
            >
              <option value="">
                {monitorCandidates.length === 0
                  ? "Belum ada auditor eksternal"
                  : "Pilih monitor eksternal"}
              </option>
              {monitorCandidates.map((auditor) => (
                <option key={auditor.userId} value={auditor.userId}>
                  {`${auditor.fullName} (${
                    auditor.homeInstitution?.name ?? "Auditor independen"
                  })`}
                </option>
              ))}
            </select>
          </Field>
        )}
      </div>

      {selectedLead &&
        (selfAudit ? (
          <div className="mt-4 space-y-2">
            <p
              className="rounded-lg border border-[color:var(--status-pending-monitor-fg)] bg-[var(--status-pending-monitor-bg)] px-3.5 py-2.5 text-sm leading-6 text-[var(--status-pending-monitor-fg)]"
              role="status"
            >
              Lead terafiliasi dengan institusi yang diaudit. Monitor eksternal
              wajib dipilih agar hasil audit tidak dinilai sepihak.
            </p>
            {monitorCandidates.length === 0 && (
              <p className="max-w-prose text-sm leading-6 text-muted">
                Belum ada auditor aktif eksternal yang dapat dipilih sebagai
                monitor. Self-audit tidak dapat disimpan sampai auditor eksternal
                tersedia.
              </p>
            )}
          </div>
        ) : (
          <p className="mt-4 max-w-prose text-sm leading-6 text-muted">
            Lead bukan dari institusi yang diaudit. Monitor tidak wajib untuk
            penugasan ini.
          </p>
        ))}

      {formError && (
        <p className="alert alert-error mt-4" role="alert">
          {formError}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-3">
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? "Menyimpan penugasan..." : "Simpan penugasan"}
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={onCancel}
          disabled={busy}
        >
          Batal
        </button>
      </div>
    </form>
  );
}

function QueueRow({
  overview,
  row,
  activeTemplateAvailable,
  isOpen,
  busy,
  onToggle,
  onBusyChange,
  onAssigned,
  onCancel,
}: {
  overview: AdminAuditsOverview;
  row: AuditOverviewQueueItem;
  activeTemplateAvailable: boolean;
  isOpen: boolean;
  busy: boolean;
  onToggle: () => void;
  onBusyChange: (busy: boolean) => void;
  onAssigned: (
    audit: AuditAssignmentSummary,
    successNotice: string,
  ) => void;
  onCancel: () => void;
}) {
  const formId = `assign-form-${row.id}`;

  return (
    <li className="py-6">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex min-h-7 items-center rounded-md border border-line bg-track px-2.5 py-1 text-sm font-semibold">
              {row.upvoteCount} dukungan
            </span>
            <span className="text-sm text-muted">
              Diajukan {formatDateWithZone(row.createdAt)}
            </span>
          </div>
          <h3 className="mt-2 font-serif text-xl">{row.institution.name}</h3>
          <p className="mt-2 max-w-prose whitespace-pre-line leading-7">
            {row.description}
          </p>
          <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
            Lokasi: {row.locationDetail}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 lg:justify-end">
          {activeTemplateAvailable ? (
            <button
              type="button"
              className="btn-secondary btn-small"
              onClick={onToggle}
              disabled={busy}
              aria-expanded={isOpen}
              aria-controls={formId}
            >
              {isOpen ? "Tutup formulir" : "Tugaskan laporan"}
            </button>
          ) : (
            <p className="max-w-[16rem] text-sm leading-6 text-muted">
              Penugasan menunggu versi template master audit yang aktif.
            </p>
          )}
        </div>
      </div>

      {isOpen && activeTemplateAvailable && (
        <AssignmentForm
          key={row.id}
          overview={overview}
          row={row}
          busy={busy}
          onBusyChange={onBusyChange}
          onAssigned={onAssigned}
          onCancel={onCancel}
        />
      )}
    </li>
  );
}

export function AuditAssignmentView() {
  const [overview, setOverview] = useState<AdminAuditsOverview | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "error" | "ready">(
    "loading",
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [refreshError, setRefreshError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [openRowId, setOpenRowId] = useState<string | null>(null);
  const [assigning, setAssigning] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchAdminAudits()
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
            : "Antrean penugasan gagal dimuat. Periksa koneksi lalu coba lagi.",
        );
        setLoadState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  async function refreshOverview() {
    setRefreshing(true);
    setRefreshError("");
    try {
      const data = await fetchAdminAudits();
      setOverview(data);
      setLoadState("ready");
      if (
        openRowId !== null &&
        (!data.activeTemplate ||
          !data.queue.some((item) => item.id === openRowId))
      ) {
        setOpenRowId(null);
      }
    } catch (error: unknown) {
      setRefreshError(
        error instanceof ApiError
          ? error.message
          : "Antrean gagal dimuat ulang. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      setRefreshing(false);
    }
  }

  function toggleAssignForm(rowId: string) {
    if (assigning) {
      return;
    }
    if (openRowId === rowId) {
      setOpenRowId(null);
      return;
    }
    setOpenRowId(rowId);
    setNotice(null);
  }

  function handleAssigned(
    audit: AuditAssignmentSummary,
    successNotice: string,
  ) {
    setOverview((current) => {
      if (!current) {
        return current;
      }
      return {
        ...current,
        queue: current.queue.filter((item) => item.id !== audit.reportId),
        audits: [audit, ...current.audits],
      };
    });
    setOpenRowId(null);
    setNotice(successNotice);
  }

  return (
    <SessionGate allow="admin">
      {(session) => (
        <AdminLayout
          active="penugasan"
          kicker="Penugasan audit Kota Balikpapan"
          title="Penugasan audit laporan"
          description="Pilih lead auditor untuk laporan komunitas berstatus Terkirim dan tentukan monitor eksternal bila lead terafiliasi dengan institusi yang diaudit. Daftar penugasan tersimpan menampilkan status laporan, hasil penerbitan, dan unduhan laporan resmi. Penugasan ulang belum tersedia pada versi ini."
          email={session.user.email}
        >
          {notice && (
            <p className="alert alert-success mb-5" role="status">
              {notice}
            </p>
          )}

          {refreshError && (
            <p className="alert alert-error mb-5" role="alert">
              {refreshError}
            </p>
          )}

          {loadState === "loading" && (
            <p role="status" className="text-muted">
              Memuat antrean penugasan...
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
              <section aria-labelledby="queue-heading">
                <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-3">
                  <div>
                    <h2 id="queue-heading" className="font-serif text-2xl">
                      Antrean laporan
                    </h2>
                    <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
                      Laporan berstatus Terkirim, urut dari dukungan terbanyak
                      lalu pengajuan paling lama.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary btn-small"
                    onClick={refreshOverview}
                    disabled={refreshing || assigning}
                    aria-busy={refreshing}
                  >
                    {refreshing ? "Memuat ulang..." : "Muat ulang antrean"}
                  </button>
                </div>

                <div className="mt-5">
                  {overview.activeTemplate ? (
                    <p className="text-sm leading-6 text-muted">
                      Template aktif versi{" "}
                      {overview.activeTemplate.versionNumber} dengan{" "}
                      {overview.activeTemplate.itemCount} indikator bobot siap
                      dipakai untuk penugasan baru.
                    </p>
                  ) : (
                    <div
                      className="rounded-lg border border-[color:var(--status-pending-monitor-fg)] bg-[var(--status-pending-monitor-bg)] p-4 text-[var(--status-pending-monitor-fg)]"
                      role="status"
                    >
                      <p className="font-semibold">
                        Penugasan belum dapat dilakukan.
                      </p>
                      <p className="mt-1 max-w-prose text-sm leading-6">
                        Belum ada versi template master audit yang aktif.
                        Penugasan diblokir sampai master audit diterbitkan.
                      </p>
                      <Link
                        href="/admin/master-audit"
                        className="link-inline mt-2"
                      >
                        Buka master audit
                      </Link>
                    </div>
                  )}
                </div>

                <div className="mt-5">
                  {overview.queue.length === 0 ? (
                    <div className="surface-panel p-5">
                      <p className="font-semibold">
                        Belum ada laporan di antrean.
                      </p>
                      <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
                        Antrean hanya berisi laporan berstatus Terkirim.
                        Laporan komunitas akan muncul di sini setelah pelapor
                        mengirim kendala.
                      </p>
                    </div>
                  ) : (
                    <ul
                      aria-label="Antrean laporan yang menunggu penugasan"
                      className="divide-y divide-line border-b border-line"
                    >
                      {overview.queue.map((row) => (
                        <QueueRow
                          key={row.id}
                          overview={overview}
                          row={row}
                          activeTemplateAvailable={
                            overview.activeTemplate !== null
                          }
                          isOpen={openRowId === row.id}
                          busy={assigning}
                          onToggle={() => toggleAssignForm(row.id)}
                          onBusyChange={setAssigning}
                          onAssigned={handleAssigned}
                          onCancel={() => setOpenRowId(null)}
                        />
                      ))}
                    </ul>
                  )}
                </div>
              </section>

              <section aria-labelledby="assignments-heading">
                <div className="border-b border-line pb-3">
                  <h2 id="assignments-heading" className="font-serif text-2xl">
                    Penugasan tersimpan
                  </h2>
                  <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
                    Penugasan terbaru tampil lebih dulu. Penugasan ulang dan
                    penghapusan belum tersedia pada versi ini.
                  </p>
                </div>

                {overview.audits.length === 0 ? (
                  <div className="surface-panel mt-5 p-5">
                    <p className="font-semibold">
                      Belum ada penugasan tersimpan.
                    </p>
                    <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
                      Pilih laporan di antrean lalu tugaskan lead auditor.
                      Penugasan yang sah akan tampil di sini beserta status
                      laporannya.
                    </p>
                  </div>
                ) : (
                  <ul
                    aria-label="Daftar penugasan audit tersimpan"
                    className="divide-y divide-line border-b border-line"
                  >
                    {overview.audits.map((audit) => {
                      const canExport =
                        audit.report.status === "published" &&
                        audit.scoreSnapshot !== null;
                      return (
                        <li key={audit.id} className="py-6">
                          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <StatusBadge status={audit.report.status} />
                                <span className="text-sm text-muted">
                                  Ditugaskan{" "}
                                  {formatDateWithZone(audit.createdAt)}
                                </span>
                                {audit.revisionCount > 0 && (
                                  <span className="text-sm text-muted">
                                    {audit.revisionCount} revisi
                                  </span>
                                )}
                              </div>
                              <h3 className="mt-2 font-serif text-xl">
                                {audit.institution.name}
                              </h3>
                              <p className="mt-2 max-w-prose whitespace-pre-line leading-7">
                                {audit.report.description}
                              </p>
                              <dl className="mt-3 grid gap-x-4 gap-y-1 text-sm leading-6 sm:grid-cols-[9rem_minmax(0,1fr)]">
                                <dt className="text-muted">Lead auditor</dt>
                                <dd>{audit.leadAuditor.fullName}</dd>
                                <dt className="text-muted">Monitor</dt>
                                <dd>
                                  {audit.monitorAuditor
                                    ? audit.monitorAuditor.fullName
                                    : "Tanpa monitor"}
                                </dd>
                                <dt className="text-muted">Template audit</dt>
                                <dd>Versi {audit.templateVersionNumber}</dd>
                                <dt className="text-muted">
                                  Tanggal penugasan
                                </dt>
                                <dd className="min-w-0 break-words">
                                  {formatDateWithZone(audit.createdAt)}
                                </dd>
                                {audit.report.status === "published" &&
                                  audit.scoreSnapshot && (
                                    <>
                                      <dt className="text-muted">
                                        Skor terbit
                                      </dt>
                                      <dd>
                                        {formatScore(
                                          audit.scoreSnapshot.totalScore,
                                        )}
                                      </dd>
                                    </>
                                  )}
                              </dl>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 lg:max-w-[16rem] lg:justify-end">
                              {canExport ? (
                                <>
                                  <ExportButton
                                    className="link-inline"
                                    href={`/api/audits/${encodeURIComponent(
                                      audit.id,
                                    )}/export?format=pdf`}
                                    label="Unduh PDF"
                                    busyLabel="Mengunduh PDF..."
                                  />
                                  <ExportButton
                                    className="link-inline"
                                    href={`/api/audits/${encodeURIComponent(
                                      audit.id,
                                    )}/export?format=csv`}
                                    label="Unduh CSV"
                                    busyLabel="Mengunduh CSV..."
                                  />
                                </>
                              ) : (
                                <p className="max-w-[16rem] text-sm leading-6 text-muted">
                                  Ekspor tersedia setelah laporan diterbitkan.
                                </p>
                              )}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>
          )}
        </AdminLayout>
      )}
    </SessionGate>
  );
}
