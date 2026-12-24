"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { Field, fieldDescribedBy } from "@/components/form-field";
import { SessionGate } from "@/components/session-gate";
import { StatePill } from "@/components/state-pill";
import { ApiError } from "@/lib/api";
import {
  fetchAdminAuditors,
  verifyAuditor,
  type AuditorStatusFilter,
} from "@/lib/auditors";
import { formatDateTime } from "@/lib/format";
import { fetchActiveInstitutionOptions } from "@/lib/institutions";
import type {
  AccountStatus,
  AdminAuditor,
  InstitutionOption,
} from "@/lib/types";

const STATUS_LABEL: Record<AccountStatus, string> = {
  pending: "Menunggu verifikasi",
  active: "Aktif",
  rejected: "Ditolak",
};

const FILTER_OPTIONS: Array<{
  value: AuditorStatusFilter;
  label: string;
}> = [
  { value: "pending", label: "Pengajuan menunggu verifikasi" },
  { value: "active", label: "Auditor aktif" },
  { value: "rejected", label: "Pengajuan ditolak" },
  { value: "all", label: "Semua auditor" },
];

const HOME_HINT =
  "Opsional. Institusi asal dipakai untuk mendeteksi self-audit; auditor independen tidak memiliki institusi asal.";
const REASON_HINT =
  "Wajib bila pengajuan ditolak. Maksimal 1000 karakter dan ditampilkan pada halaman status auditor.";

function formatWita(value: string | null): string {
  const label = formatDateTime(value);
  return label ? `${label} WITA` : "Belum tercatat";
}

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toLocaleString("id-ID", {
      maximumFractionDigits: 1,
    })} MB`;
  }
  if (bytes >= 1024) {
    return `${(bytes / 1024).toLocaleString("id-ID", {
      maximumFractionDigits: 1,
    })} KB`;
  }
  return `${bytes} B`;
}

interface OptionsState {
  status: "loading" | "error" | "ready";
  items: InstitutionOption[];
  message?: string;
}

interface VerificationFormProps {
  auditor: AdminAuditor;
  options: OptionsState;
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
  onRetryOptions: () => void;
  onVerified: (auditor: AdminAuditor) => void;
  onCancel: () => void;
}

function VerificationForm({
  auditor,
  options,
  busy,
  onBusyChange,
  onRetryOptions,
  onVerified,
  onCancel,
}: VerificationFormProps) {
  const [homeInstitutionId, setHomeInstitutionId] = useState(
    auditor.homeInstitution?.id ?? "",
  );
  const [reason, setReason] = useState("");
  const [homeError, setHomeError] = useState<string | null>(null);
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const homeSelectId = `verify-home-${auditor.userId}`;
  const reasonId = `verify-reason-${auditor.userId}`;

  useEffect(() => {
    document.getElementById(homeSelectId)?.focus();
  }, [homeSelectId]);

  function applyServerError(error: ApiError) {
    const homeMessage = error.fieldErrors.homeInstitutionId?.[0];
    const reasonMessage = error.fieldErrors.rejectionReason?.[0];

    if (homeMessage) {
      setHomeError(homeMessage);
      document.getElementById(homeSelectId)?.focus();
    }
    if (reasonMessage) {
      setReasonError(reasonMessage);
      document.getElementById(reasonId)?.focus();
    }
    if (!homeMessage && !reasonMessage) {
      setFormError(error.message);
    } else {
      setFormError(
        error.fieldErrors.form?.[0] ?? null,
      );
    }
  }

  async function submitVerification(action: "approve" | "reject") {
    if (busy) {
      return;
    }
    setHomeError(null);
    setReasonError(null);
    setFormError(null);

    const trimmedReason = reason.trim();
    if (action === "reject") {
      if (trimmedReason === "") {
        setReasonError("Alasan penolakan wajib diisi.");
        document.getElementById(reasonId)?.focus();
        return;
      }
      if (trimmedReason.length > 1000) {
        setReasonError("Alasan penolakan maksimal 1000 karakter.");
        document.getElementById(reasonId)?.focus();
        return;
      }
    }

    onBusyChange(true);
    try {
      const updated = await verifyAuditor(auditor.userId, {
        action,
        homeInstitutionId: homeInstitutionId || null,
        ...(action === "reject" ? { rejectionReason: trimmedReason } : {}),
      });
      onVerified(updated);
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

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
  }

  return (
    <form
      noValidate
      onSubmit={handleFormSubmit}
      aria-busy={busy}
      className="surface-panel mt-5 p-5"
    >
      <p className="font-semibold">
        Verifikasi pengajuan {auditor.fullName}
      </p>
      <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
        Periksa dokumen kredensial sebelum memutuskan. Institusi asal dapat
        diubah atau dikosongkan untuk auditor independen.
      </p>

      {options.status === "loading" && (
        <p role="status" className="mt-4 text-sm text-muted">
          Memuat daftar institusi aktif...
        </p>
      )}

      {options.status === "error" && (
        <div className="mt-4 space-y-3">
          <p className="alert alert-error" role="alert">
            {options.message ??
              "Daftar institusi gagal dimuat. Periksa koneksi lalu coba lagi."}
          </p>
          <button
            type="button"
            className="btn-secondary btn-small"
            onClick={onRetryOptions}
            disabled={busy}
          >
            Coba lagi daftar institusi
          </button>
        </div>
      )}

      {options.status === "ready" && (
        <>
          <div className="mt-4 grid gap-5 md:grid-cols-2">
            <Field
              id={homeSelectId}
              label="Institusi asal"
              error={homeError ?? undefined}
              hint={HOME_HINT}
            >
              <select
                id={homeSelectId}
                name="homeInstitutionId"
                value={homeInstitutionId}
                disabled={busy}
                aria-invalid={Boolean(homeError)}
                aria-describedby={fieldDescribedBy(
                  homeSelectId,
                  homeError ?? undefined,
                  HOME_HINT,
                )}
                onChange={(event) => {
                  setHomeInstitutionId(event.target.value);
                  setHomeError(null);
                  setFormError(null);
                }}
                className="input-control"
              >
                <option value="">
                  Auditor independen (tanpa institusi asal)
                </option>
                {auditor.homeInstitution &&
                  !options.items.some(
                    (item) => item.id === auditor.homeInstitution?.id,
                  ) && (
                    <option value={auditor.homeInstitution.id}>
                      {auditor.homeInstitution.name} (nonaktif)
                    </option>
                  )}
                {options.items.map((institution) => (
                  <option key={institution.id} value={institution.id}>
                    {institution.name}
                  </option>
                ))}
              </select>
            </Field>

            <div>
              <p className="max-w-prose text-sm leading-6 text-muted">
                Daftar institusi aktif dikelola admin. Bila institusi asal belum
                tersedia,{" "}
                <Link href="/admin/institusi" className="link-inline">
                  tambahkan institusi
                </Link>{" "}
                terlebih dahulu atau aktifkan sebagai auditor independen.
              </p>
            </div>
          </div>

          <div className="mt-5">
            <Field
              id={reasonId}
              label="Alasan penolakan"
              error={reasonError ?? undefined}
              hint={REASON_HINT}
            >
              <textarea
                id={reasonId}
                name="rejectionReason"
                rows={3}
                value={reason}
                disabled={busy}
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
                className="input-control"
                placeholder="Tulis alasan bila pengajuan ditolak"
              />
            </Field>
          </div>

          {formError && (
            <p className="alert alert-error mt-4" role="alert">
              {formError}
            </p>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              className="btn-primary"
              disabled={busy}
              onClick={() => submitVerification("approve")}
            >
              {busy ? "Memproses..." : "Aktifkan auditor"}
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={busy}
              onClick={() => submitVerification("reject")}
            >
              {busy ? "Memproses..." : "Tolak pengajuan"}
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={busy}
              onClick={onCancel}
            >
              Batal
            </button>
          </div>
        </>
      )}
    </form>
  );
}

export function AuditorVerificationView() {
  const [statusFilter, setStatusFilter] =
    useState<AuditorStatusFilter>("pending");
  const [auditors, setAuditors] = useState<AdminAuditor[] | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "error" | "ready">(
    "loading",
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [openUserId, setOpenUserId] = useState<string | null>(null);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const [options, setOptions] = useState<OptionsState>({
    status: "loading",
    items: [],
  });
  const [optionsAttempt, setOptionsAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchAdminAuditors(statusFilter)
      .then((data) => {
        if (cancelled) {
          return;
        }
        setAuditors(data);
        setLoadState("ready");
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : "Daftar pengajuan auditor gagal dimuat. Periksa koneksi lalu coba lagi.",
        );
        setLoadState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [statusFilter, attempt]);

  useEffect(() => {
    let cancelled = false;
    fetchActiveInstitutionOptions()
      .then((items) => {
        if (cancelled) {
          return;
        }
        setOptions({ status: "ready", items });
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        setOptions({
          status: "error",
          items: [],
          message:
            error instanceof ApiError
              ? error.message
              : "Daftar institusi gagal dimuat. Periksa koneksi lalu coba lagi.",
        });
      });
    return () => {
      cancelled = true;
    };
  }, [optionsAttempt]);

  function changeFilter(next: AuditorStatusFilter) {
    if (next === statusFilter) {
      return;
    }
    setStatusFilter(next);
    setAuditors(null);
    setLoadState("loading");
    setErrorMessage("");
    setOpenUserId(null);
    setNotice(null);
  }

  function retryList() {
    setAuditors(null);
    setLoadState("loading");
    setErrorMessage("");
    setAttempt((value) => value + 1);
  }

  function retryOptions() {
    setOptions({ status: "loading", items: [] });
    setOptionsAttempt((value) => value + 1);
  }

  function handleVerified(updated: AdminAuditor) {
    setAuditors((current) => {
      if (!current) {
        return current;
      }
      if (statusFilter !== "all" && updated.status !== statusFilter) {
        return current.filter((item) => item.userId !== updated.userId);
      }
      return current.map((item) =>
        item.userId === updated.userId ? updated : item,
      );
    });
    setOpenUserId(null);
    setNotice(
      updated.status === "active"
        ? `${updated.fullName} diaktifkan sebagai auditor. Akun kini tersedia sebagai kandidat penugasan.`
        : `${updated.fullName} ditolak. Alasan penolakan tersimpan dan tampil di halaman status auditor.`,
    );
  }

  const emptyMessage =
    statusFilter === "pending"
      ? "Belum ada pengajuan auditor yang menunggu verifikasi."
      : statusFilter === "active"
        ? "Belum ada auditor aktif."
        : statusFilter === "rejected"
          ? "Belum ada pengajuan auditor yang ditolak."
          : "Belum ada akun auditor.";

  return (
    <SessionGate allow="admin">
      {(session) => (
        <AdminLayout
          active="verifikasi"
          kicker="Verifikasi auditor Kota Balikpapan"
          title="Verifikasi pengajuan auditor"
          description="Periksa kredensial auditor, tetapkan institusi asal untuk deteksi self-audit, lalu aktifkan atau tolak pengajuan. Hanya auditor aktif yang tersedia sebagai kandidat penugasan."
          email={session.user.email}
        >
          {notice && (
            <p className="alert alert-success mb-5" role="status">
              {notice}
            </p>
          )}

          <div className="grid gap-4 border-b border-line pb-5 sm:grid-cols-[minmax(0,1fr)_18rem] sm:items-end">
            <div>
              <label htmlFor="auditor-status-filter" className="field-label">
                Saring status auditor
              </label>
              <select
                id="auditor-status-filter"
                value={statusFilter}
                onChange={(event) =>
                  changeFilter(event.target.value as AuditorStatusFilter)
                }
                className="input-control sm:max-w-xs"
              >
                {FILTER_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <p className="max-w-prose text-sm leading-6 text-muted sm:text-right">
              Dokumen kredensial hanya dapat dibuka oleh admin dan auditor
              pemilik. Setiap pembukaan dokumen dicatat di audit log.
            </p>
          </div>

          {loadState === "loading" && (
            <p role="status" className="mt-6 text-muted">
              Memuat daftar pengajuan auditor...
            </p>
          )}

          {loadState === "error" && (
            <div className="mt-6 space-y-4">
              <p className="alert alert-error" role="alert">
                {errorMessage}
              </p>
              <button
                type="button"
                className="btn-secondary"
                onClick={retryList}
              >
                Coba lagi
              </button>
            </div>
          )}

          {loadState === "ready" && auditors && (
            <div className="mt-6">
              {auditors.length === 0 ? (
                <div className="surface-panel p-5">
                  <p className="font-semibold">{emptyMessage}</p>
                  <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
                    Pengajuan auditor masuk lewat pendaftaran auditor publik.
                    Pilih saringan status lain untuk melihat riwayat auditor
                    yang sudah diverifikasi.
                  </p>
                </div>
              ) : (
                <>
                  <p className="text-sm text-muted">
                    Menampilkan {auditors.length} akun auditor.
                  </p>
                  <ol
                    aria-label="Daftar akun auditor"
                    className="mt-4 divide-y divide-line border-y border-line"
                  >
                    {auditors.map((auditor, index) => {
                      const submittedLabel = formatWita(auditor.createdAt);
                      const verifiedLabel = formatWita(auditor.verifiedAt);
                      const isOpen = openUserId === auditor.userId;
                      const isBusy = busyUserId === auditor.userId;

                      return (
                        <li key={auditor.userId} className="py-6">
                          <div className="grid gap-4 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:items-start lg:gap-5">
                            <span
                              aria-hidden="true"
                              className="font-serif text-2xl leading-none text-accent tabular-nums"
                            >
                              {String(index + 1).padStart(2, "0")}
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <StatePill
                                  tone={
                                    auditor.status === "pending"
                                      ? "warning"
                                      : auditor.status === "active"
                                        ? "info"
                                        : "danger"
                                  }
                                >
                                  {STATUS_LABEL[auditor.status]}
                                </StatePill>
                                <span className="text-sm text-muted">
                                  Diajukan {submittedLabel}
                                </span>
                              </div>
                              <h2 className="mt-2 font-serif text-xl break-words">
                                {auditor.fullName}
                              </h2>
                              <p className="mt-1 break-all text-sm text-muted">
                                {auditor.email}
                              </p>

                              <dl className="mt-3 grid gap-x-4 gap-y-1 text-sm leading-6 sm:grid-cols-[11rem_minmax(0,1fr)]">
                                <dt className="text-muted">Institusi asal</dt>
                                <dd>
                                  {auditor.homeInstitution?.name ??
                                    "Auditor independen"}
                                </dd>
                                {auditor.status !== "pending" && (
                                  <>
                                    <dt className="text-muted">
                                      Diverifikasi pada
                                    </dt>
                                    <dd>{verifiedLabel}</dd>
                                  </>
                                )}
                                {auditor.status === "rejected" && (
                                  <>
                                    <dt className="text-muted">
                                      Alasan penolakan
                                    </dt>
                                    <dd className="break-words">
                                      {auditor.rejectionReason?.trim() ||
                                        "Alasan tidak tercatat."}
                                    </dd>
                                  </>
                                )}
                              </dl>

                              <div className="mt-4">
                                <h3 className="text-sm font-semibold">
                                  Dokumen kredensial
                                </h3>
                                {auditor.credentials.length === 0 ? (
                                  <p className="mt-1 text-sm leading-6 text-muted">
                                    Tidak ada dokumen kredensial yang tercatat
                                    untuk pengajuan ini.
                                  </p>
                                ) : (
                                  <ul
                                    aria-label={`Dokumen kredensial ${auditor.fullName}`}
                                    className="mt-1 space-y-1"
                                  >
                                    {auditor.credentials.map((credential) => (
                                      <li key={credential.id} className="min-w-0">
                                        <a
                                          href={`/api/admin/auditors/${encodeURIComponent(
                                            auditor.userId,
                                          )}/credentials/${encodeURIComponent(
                                            credential.id,
                                          )}`}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="link-inline inline-flex min-h-11 items-center break-words"
                                        >
                                          Periksa {credential.originalName}
                                        </a>
                                        <p className="text-sm text-muted">
                                          {credential.mimeType},{" "}
                                          {formatFileSize(credential.sizeBytes)}
                                          , diunggah{" "}
                                          {formatWita(credential.uploadedAt)}
                                        </p>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            </div>
                            <div className="lg:justify-self-end">
                              {auditor.status === "pending" && (
                                <button
                                  type="button"
                                  className="btn-secondary btn-small"
                                  disabled={busyUserId !== null}
                                  aria-expanded={isOpen}
                                  aria-controls={`verify-form-${auditor.userId}`}
                                  onClick={() => {
                                    setOpenUserId(isOpen ? null : auditor.userId);
                                    setNotice(null);
                                  }}
                                >
                                  {isOpen
                                    ? "Tutup pemeriksaan"
                                    : "Verifikasi pengajuan"}
                                </button>
                              )}
                            </div>
                          </div>

                          {isOpen && auditor.status === "pending" && (
                            <div id={`verify-form-${auditor.userId}`}>
                              <VerificationForm
                                key={auditor.userId}
                                auditor={auditor}
                                options={options}
                                busy={isBusy}
                                onBusyChange={(busy) =>
                                  setBusyUserId(busy ? auditor.userId : null)
                                }
                                onRetryOptions={retryOptions}
                                onVerified={handleVerified}
                                onCancel={() => setOpenUserId(null)}
                              />
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                </>
              )}
            </div>
          )}
        </AdminLayout>
      )}
    </SessionGate>
  );
}
