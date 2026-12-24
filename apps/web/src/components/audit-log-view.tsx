"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AdminLayout } from "./admin-layout";
import { AuditorLayout } from "./auditor-layout";
import { Field, fieldDescribedBy } from "./form-field";
import { SessionGate } from "./session-gate";
import { ApiError } from "@/lib/api";
import { fetchAuditLogs } from "@/lib/audit-logs";
import { formatDateTime } from "@/lib/format";
import type { AuditLogItem, AuditLogListResponse, UserRole } from "@/lib/types";

const PAGE_SIZE = 20;
const DATE_FROM_HINT =
  "Contoh: 2026-12-23 (tahun-bulan-hari). Mengikuti hari kalender WITA dan tidak boleh setelah tanggal akhir.";
const DATE_TO_HINT =
  "Contoh: 2026-12-23 (tahun-bulan-hari). Mengikuti hari kalender WITA dan tidak boleh sebelum tanggal awal.";

const ACTION_LABELS: Record<string, string> = {
  "user.registered": "Registrasi pengguna",
  "auditor.registered": "Pendaftaran auditor",
  "auth.login": "Masuk akun",
  "auth.logout": "Keluar akun",
  "auditor.verified": "Verifikasi auditor disetujui",
  "auditor.rejected": "Verifikasi auditor ditolak",
  "auditor.credential.viewed": "Dokumen kredensial dibuka",
  "institution.created": "Institusi dibuat",
  "institution.updated": "Institusi diperbarui",
  "zone.created": "Zona dibuat",
  "zone.updated": "Zona diperbarui",
  "indicator.created": "Indikator dibuat",
  "indicator.updated": "Indikator diperbarui",
  "checklist_draft.saved": "Draft template audit disimpan",
  "checklist_version.published": "Versi template audit diterbitkan",
  "report.created": "Laporan dibuat",
  "report.media.viewed": "Bukti laporan dibuka",
  "report.rejected": "Laporan ditolak saat tinjau bukti",
  "report.published": "Skor dan laporan resmi diterbitkan",
  "report.exported": "Laporan resmi diekspor",
  "report.archived": "Laporan diarsipkan",
  "audit.assigned": "Audit ditugaskan",
  "audit.review_started": "Tinjau bukti dimulai",
  "audit.review_accepted": "Bukti laporan dinyatakan valid",
  "audit.stage_saved": "Tahap audit disimpan",
  "audit.submitted_to_monitor": "Hasil audit dikirim ke monitor",
  "audit.resubmitted_to_monitor": "Hasil revisi dikirim ulang ke monitor",
  "audit.published_by_lead": "Lead mengonfirmasi penerbitan skor",
  "monitor.note_added": "Catatan monitoring ditambahkan",
  "monitor.approved": "Monitor menyetujui penerbitan",
  "monitor.rejected": "Monitor meminta revisi",
};

const ENTITY_LABELS: Record<string, string> = {
  audit: "Audit",
  report: "Laporan",
  institution: "Institusi",
  zone: "Zona",
  indicator: "Indikator",
  checklist_template_version: "Versi template audit",
  auditor_profile: "Profil auditor",
  auditor_credential: "Kredensial auditor",
  user: "Akun",
  score_snapshot: "Snapshot skor",
};

const ROLE_LABELS: Record<UserRole, string> = {
  user: "Pengguna",
  auditor: "Auditor",
  admin: "Admin",
};

interface AppliedFilters {
  action: string;
  from: string;
  to: string;
}

function formatWita(value: string): string {
  const formatted = formatDateTime(value);
  return formatted ? `${formatted} WITA` : "Waktu tidak tersedia";
}

function actionLabel(action: string): string {
  return ACTION_LABELS[action] ?? action;
}

function entityLabel(entityType: string): string {
  return ENTITY_LABELS[entityType] ?? entityType;
}

function AuditLogContent() {
  const [page, setPage] = useState(1);
  const [filterAction, setFilterAction] = useState("");
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");
  const [applied, setApplied] = useState<AppliedFilters>({
    action: "",
    from: "",
    to: "",
  });
  const [attempt, setAttempt] = useState(0);
  const [data, setData] = useState<AuditLogListResponse | null>(null);
  const [availableActions, setAvailableActions] = useState<string[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "error" | "ready">(
    "loading",
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [filterError, setFilterError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchAuditLogs({
      page,
      pageSize: PAGE_SIZE,
      action: applied.action || undefined,
      from: applied.from || undefined,
      to: applied.to || undefined,
    })
      .then((response) => {
        if (cancelled) {
          return;
        }
        setData(response);
        setAvailableActions(response.actions);
        setLoadState("ready");
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : "Audit log gagal dimuat. Periksa koneksi lalu coba lagi.",
        );
        setLoadState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [page, applied, attempt]);

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFilterError(null);
    if (filterFrom && filterTo && filterFrom > filterTo) {
      setFilterError("Tanggal awal tidak boleh setelah tanggal akhir.");
      document.getElementById("audit-log-from")?.focus();
      return;
    }
    setLoadState("loading");
    setErrorMessage("");
    setPage(1);
    setApplied({
      action: filterAction,
      from: filterFrom,
      to: filterTo,
    });
    setAttempt((value) => value + 1);
  }

  function resetFilters() {
    setFilterAction("");
    setFilterFrom("");
    setFilterTo("");
    setFilterError(null);
    setLoadState("loading");
    setErrorMessage("");
    setPage(1);
    setApplied({ action: "", from: "", to: "" });
    setAttempt((value) => value + 1);
  }

  function retry() {
    setLoadState("loading");
    setErrorMessage("");
    setAttempt((value) => value + 1);
  }

  function goToPage(next: number) {
    if (!data || next < 1 || next > data.totalPages || next === page) {
      return;
    }
    setLoadState("loading");
    setErrorMessage("");
    setPage(next);
  }

  const actionOptions = Array.from(
    new Set(
      [...availableActions, filterAction].filter(
        (value): value is string => value !== "",
      ),
    ),
  ).sort((left, right) =>
    actionLabel(left).localeCompare(actionLabel(right), "id-ID"),
  );
  const hasFilters = Boolean(
    applied.action || applied.from || applied.to,
  );

  return (
    <div>
      <p className="surface-panel max-w-prose p-4 text-sm leading-6 text-muted">
        Audit log bersifat baca saja. Catatan tidak dapat diubah atau dihapus,
        dan metadata internal seperti kata sandi atau token tidak ditampilkan.
      </p>

      <form
        noValidate
        onSubmit={applyFilters}
        className="mt-5 grid gap-4 border-b border-line pb-5 lg:grid-cols-[minmax(14rem,1fr)_minmax(10rem,12rem)_minmax(10rem,12rem)_auto] lg:items-end"
      >
        <Field id="audit-log-action" label="Saring aksi">
          <select
            id="audit-log-action"
            value={filterAction}
            onChange={(event) => {
              setFilterAction(event.target.value);
              setFilterError(null);
            }}
            className="input-control"
          >
            <option value="">Semua aksi</option>
            {actionOptions.map((action) => (
              <option key={action} value={action}>
                {actionLabel(action)}
              </option>
            ))}
          </select>
        </Field>

        <Field
          id="audit-log-from"
          label="Dari tanggal"
          error={filterError ?? undefined}
          hint={DATE_FROM_HINT}
        >
          <input
            id="audit-log-from"
            type="date"
            value={filterFrom}
            max={filterTo || undefined}
            aria-invalid={Boolean(filterError)}
            aria-describedby={fieldDescribedBy(
              "audit-log-from",
              filterError ?? undefined,
              DATE_FROM_HINT,
            )}
            onChange={(event) => {
              setFilterFrom(event.target.value);
              setFilterError(null);
            }}
            className="input-control"
          />
        </Field>

        <Field
          id="audit-log-to"
          label="Sampai tanggal"
          hint={DATE_TO_HINT}
        >
          <input
            id="audit-log-to"
            type="date"
            value={filterTo}
            min={filterFrom || undefined}
            aria-describedby={fieldDescribedBy(
              "audit-log-to",
              undefined,
              DATE_TO_HINT,
            )}
            onChange={(event) => {
              setFilterTo(event.target.value);
              setFilterError(null);
            }}
            className="input-control"
          />
        </Field>

        <div className="flex flex-wrap gap-2">
          <button type="submit" className="btn-primary">
            Terapkan filter
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={resetFilters}
          >
            Reset
          </button>
        </div>
      </form>

      {filterError && (
        <p className="alert alert-error mt-4" role="alert">
          {filterError}
        </p>
      )}

      {loadState === "loading" && (
        <p role="status" className="mt-6 text-muted">
          Memuat catatan audit...
        </p>
      )}

      {loadState === "error" && (
        <div className="mt-6 space-y-4">
          <p className="alert alert-error" role="alert">
            {errorMessage}
          </p>
          <button type="button" className="btn-secondary" onClick={retry}>
            Coba lagi
          </button>
        </div>
      )}

      {loadState === "ready" && data && (
        <>
          <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-3">
            <p className="text-sm text-muted">
              Menampilkan {data.items.length} dari {data.total} catatan audit
            </p>
            <p className="text-sm text-muted">
              Halaman {data.page} dari {data.totalPages}
            </p>
          </div>

          {data.items.length === 0 ? (
            <div className="surface-panel mt-6 p-5">
              <p className="font-semibold">
                {hasFilters
                  ? "Tidak ada catatan yang cocok dengan filter."
                  : "Belum ada catatan audit untuk akun ini."}
              </p>
              <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
                {hasFilters
                  ? "Ubah aksi atau rentang tanggal, lalu terapkan kembali."
                  : "Catatan akan muncul setelah aktivitas yang diaudit dilakukan."}
              </p>
              {hasFilters && (
                <button
                  type="button"
                  className="btn-secondary mt-4"
                  onClick={resetFilters}
                >
                  Reset filter
                </button>
              )}
            </div>
          ) : (
            <ol
              aria-label="Daftar catatan audit"
              className="mt-2 divide-y divide-line"
            >
              {data.items.map((entry) => (
                <AuditLogRow key={entry.id} entry={entry} />
              ))}
            </ol>
          )}

          <nav
            aria-label="Navigasi halaman audit log"
            className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4"
          >
            <button
              type="button"
              className="btn-secondary btn-small"
              disabled={data.page <= 1}
              onClick={() => goToPage(data.page - 1)}
            >
              Sebelumnya
            </button>
            <span className="text-sm text-muted">
              Halaman {data.page} dari {data.totalPages}
            </span>
            <button
              type="button"
              className="btn-secondary btn-small"
              disabled={data.page >= data.totalPages}
              onClick={() => goToPage(data.page + 1)}
            >
              Berikutnya
            </button>
          </nav>
        </>
      )}
    </div>
  );
}

function AuditLogRow({ entry }: { entry: AuditLogItem }) {
  return (
    <li className="grid gap-3 py-4 md:grid-cols-[11rem_minmax(0,1fr)] md:gap-5">
      <p className="text-sm leading-6 text-muted">
        <time dateTime={entry.createdAt}>{formatWita(entry.createdAt)}</time>
      </p>
      <dl className="grid min-w-0 gap-3 sm:grid-cols-3">
        <div className="min-w-0">
          <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
            Aktor
          </dt>
          <dd className="mt-1 break-words text-sm leading-6">
            {entry.actor
              ? `${entry.actor.fullName} (${ROLE_LABELS[entry.actor.role] ?? entry.actor.role})`
              : "Sistem atau akun sudah dihapus"}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
            Aksi
          </dt>
          <dd className="mt-1 break-words text-sm leading-6">
            {actionLabel(entry.action)}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
            Entitas
          </dt>
          <dd className="mt-1 break-words text-sm leading-6">
            {entityLabel(entry.entityType)}
            <span className="mt-1 block break-all font-mono text-xs text-muted">
              {entry.entityId ?? "Tanpa ID entitas"}
            </span>
          </dd>
        </div>
      </dl>
    </li>
  );
}

interface AuditLogViewProps {
  scope: "admin" | "auditor";
}

export function AuditLogView({ scope }: AuditLogViewProps) {
  const isAdmin = scope === "admin";
  return (
    <SessionGate allow={isAdmin ? "admin" : "auditor-active"}>
      {(session) =>
        isAdmin ? (
          <AdminLayout
            active="audit-log"
            kicker="Jejak audit Kota Balikpapan"
            title="Audit log"
            description="Semua catatan aktivitas penting pada sistem, dengan filter aksi dan tanggal. Catatan bersifat baca saja dan tidak menampilkan metadata sensitif."
            email={session.user.email}
          >
            <AuditLogContent />
          </AdminLayout>
        ) : (
          <AuditorLayout
            active="aktivitas"
            kicker="Jejak aktivitas auditor"
            title="Aktivitas saya"
            description="Catatan audit yang dibuat oleh akun auditor Anda sendiri. Aktivitas pengguna lain tidak ditampilkan, dan data internal pelapor tidak disertakan."
            email={session.user.email}
          >
            <AuditLogContent />
          </AuditorLayout>
        )
      }
    </SessionGate>
  );
}
