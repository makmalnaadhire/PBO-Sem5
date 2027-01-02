"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type RefObject,
} from "react";
import { AuditorLayout } from "@/components/auditor-layout";
import { ExportButton } from "@/components/export-button";
import { Field, fieldDescribedBy } from "@/components/form-field";
import { ModalDialog } from "@/components/modal-dialog";
import { ProgressContent } from "@/components/progress-button";
import { ScoreTape } from "@/components/ScoreTape";
import { SessionGate } from "@/components/session-gate";
import { StatePill } from "@/components/state-pill";
import { SuccessCheckmark } from "@/components/success-checkmark";
import { ApiError } from "@/lib/api";
import {
  addAuditorMonitorNote,
  decideAuditorMonitor,
  fetchAuditorTask,
  publishAuditorTask,
  resubmitAuditorTask,
  reviewAuditorTask,
  saveAuditorStage,
} from "@/lib/audits";
import { StatusBadge } from "@/components/status-badge";
import { formatDateTime, formatScore } from "@/lib/format";
import { formatWeight } from "@/lib/master-audit-format";
import { reportStatusLabel } from "@/lib/report-status";
import { formatScoreValue, scoreCategory } from "@/lib/score";
import type {
  AuditorTaskDetail,
  AuditorTaskEntry,
  AuditorTaskScoreItem,
  AuditorTaskStage,
  AuditorTaskTemplateItem,
  AuthUser,
  ReportStatus,
} from "@/lib/types";

const EMPTY_ITEMS: AuditorTaskTemplateItem[] = [];
const TERMINAL_ACCESS_CODES: Record<string, true> = {
  REPORT_ARCHIVED: true,
  AUDIT_ACCESS_DENIED: true,
};

const REJECT_REASON_HINT =
  "Wajib diisi. Maksimal 1000 karakter. Alasan disimpan untuk pelapor dan audit log.";
const MONITOR_REASON_HINT =
  "Wajib diisi. Maksimal 1000 karakter. Alasan dicatat pada riwayat status dan audit log.";
const NOTE_HINT = "Wajib diisi. Maksimal 2000 karakter.";
const VALUE_HINT = "Contoh: 85. Angka 0 sampai 100.";
const FINDING_HINT = "Tulis hasil ukur dan temuan. Opsional, maksimal 2000 karakter.";
const VALUE_GUIDE = [
  "0 = tidak ada atau tidak bisa dipakai",
  "30 = ada, tetapi butuh bantuan orang lain",
  "60 = bisa dipakai mandiri, tetapi ada ukuran yang tidak memenuhi standar",
  "100 = semua yang diperiksa memenuhi standar",
];
const DRAFT_BLOCK_MESSAGE =
  "Masih ada isian tahap yang belum disimpan. Simpan atau batalkan perubahan terlebih dahulu.";
const UNSAVED_LEAVE_MESSAGE =
  "Ada isian tahap audit yang belum disimpan. Yakin ingin meninggalkan halaman?";
const PUBLISH_SUCCESS_NOTICE =
  "Skor aksesibilitas telah diterbitkan dan tersedia di direktori publik.";
const MONITOR_PUBLISH_SUCCESS_NOTICE =
  "Hasil audit disetujui dan skor telah diterbitkan.";

function isTerminalTaskError(error: unknown): error is ApiError {
  return (
    error instanceof ApiError &&
    (error.status === 404 ||
      (error.status === 403 && TERMINAL_ACCESS_CODES[error.code] === true))
  );
}

function describeError(error: unknown, fallback: string): string {
  return error instanceof ApiError && error.message.trim()
    ? error.message
    : fallback;
}

function validateStageValue(rawValue: string): string | null {
  const trimmed = rawValue.trim();
  if (trimmed === "") {
    return "Nilai indikator wajib diisi.";
  }
  const numeric = Number(trimmed);
  if (!Number.isFinite(numeric)) {
    return "Nilai indikator harus berupa angka yang valid.";
  }
  if (numeric < 0 || numeric > 100) {
    return "Nilai indikator harus di antara 0 dan 100.";
  }
  return null;
}

interface PublishConfirmPanelProps {
  titleId: string;
  error: string | null;
  busy: boolean;
  busyLabel: string;
  capReason?: string | null;
  disabled?: boolean;
  blockedMessage?: string;
  returnFocusRef: RefObject<HTMLElement | null>;
  onConfirm: () => void;
  onCancel: () => void;
}

function PublishConfirmPanel({
  titleId,
  error,
  busy,
  busyLabel,
  capReason = null,
  disabled = false,
  blockedMessage,
  returnFocusRef,
  onConfirm,
  onCancel,
}: PublishConfirmPanelProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);

  return (
    <ModalDialog
      labelledBy={titleId}
      onClose={onCancel}
      returnFocusRef={returnFocusRef}
      initialFocusRef={titleRef}
      dismissible={!busy}
      panelClassName="score-callout w-full max-w-md"
    >
      <h3
        ref={titleRef}
        id={titleId}
        tabIndex={-1}
        className="text-lg font-extrabold"
      >
        Konfirmasi penerbitan skor
      </h3>
      <p className="mt-2 max-w-prose text-sm leading-6">
        Setelah diterbitkan, skor dan temuan langsung tampil di direktori publik
        serta tidak dapat diubah lagi. Pastikan ringkasan nilai sudah benar.
      </p>
      {capReason && (
        <p className="mt-3 max-w-prose text-sm leading-6 font-semibold">
          {capReason}
        </p>
      )}
      {error && (
        <p className="alert alert-error mt-3" role="alert">
          {error}
        </p>
      )}
      {blockedMessage && (
        <p className="mt-3 max-w-prose text-sm leading-6 font-semibold" role="status">
          {blockedMessage}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          className="btn-score-confirm"
          onClick={onConfirm}
          disabled={busy || disabled}
        >
          {busy ? busyLabel : "Ya, terbitkan sekarang"}
        </button>
        <button
          type="button"
          className="btn-score-cancel"
          onClick={onCancel}
          disabled={busy}
        >
          Batal
        </button>
      </div>
    </ModalDialog>
  );
}

function valueErrorKey(indicatorId: string): string {
  return `value-${indicatorId}`;
}

function findingErrorKey(indicatorId: string): string {
  return `finding-${indicatorId}`;
}

function valueInputId(stage: number, indicatorId: string): string {
  return `stage-${stage}-value-${indicatorId}`;
}

function findingInputId(stage: number, indicatorId: string): string {
  return `stage-${stage}-finding-${indicatorId}`;
}

interface StageInputState {
  values: Record<string, string>;
  findings: Record<string, string>;
}

function buildStageInputs(
  items: AuditorTaskTemplateItem[],
  entries: AuditorTaskEntry[],
): StageInputState {
  const entryByIndicator = new Map(
    entries.map((entry) => [entry.indicatorId, entry]),
  );
  const values: Record<string, string> = {};
  const findings: Record<string, string> = {};

  for (const item of items) {
    const entry = entryByIndicator.get(item.indicatorId);
    values[item.indicatorId] =
      entry && entry.valueNumeric !== null
        ? String(entry.valueNumeric)
        : "";
    findings[item.indicatorId] = entry?.finding ?? "";
  }

  return { values, findings };
}

function stageInputsEqual(
  left: StageInputState,
  right: StageInputState,
  items: AuditorTaskTemplateItem[],
): boolean {
  return items.every(
    (item) =>
      (left.values[item.indicatorId] ?? "") ===
        (right.values[item.indicatorId] ?? "") &&
      (left.findings[item.indicatorId] ?? "") ===
        (right.findings[item.indicatorId] ?? ""),
  );
}

function mapStageServerErrors(
  error: ApiError,
  items: AuditorTaskTemplateItem[],
): Record<string, string> {
  const mapped: Record<string, string> = {};

  for (const [field, messages] of Object.entries(error.fieldErrors)) {
    const message = messages[0];
    if (!message) {
      continue;
    }
    const match = /^entries\.(\d+)\.(valueNumeric|finding)$/.exec(field);
    if (!match) {
      continue;
    }
    const item = items[Number(match[1])];
    if (!item) {
      continue;
    }
    if (match[2] === "valueNumeric") {
      mapped[valueErrorKey(item.indicatorId)] = message;
    } else {
      mapped[findingErrorKey(item.indicatorId)] = message;
    }
  }

  return mapped;
}

function firstStageErrorId(
  stage: number,
  items: AuditorTaskTemplateItem[],
  errors: Record<string, string>,
): string | null {
  for (const item of items) {
    if (errors[valueErrorKey(item.indicatorId)]) {
      return valueInputId(stage, item.indicatorId);
    }
    if (errors[findingErrorKey(item.indicatorId)]) {
      return findingInputId(stage, item.indicatorId);
    }
  }
  return null;
}

function IndicatorSummary({ item }: { item: AuditorTaskTemplateItem }) {
  return (
    <div className="min-w-0">
      <p className="text-sm text-muted">{item.zoneName}</p>
      <p className="mt-0.5 font-semibold break-words">{item.indicatorName}</p>
      {item.indicatorDescription && (
        <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
          {item.indicatorDescription}
        </p>
      )}
    </div>
  );
}

function IndicatorWeight({ weight }: { weight: number }) {
  return (
    <div className="sm:text-right">
      <p className="font-semibold tabular-nums">{formatWeight(weight)}</p>
      <p className="text-sm text-muted">Bobot</p>
    </div>
  );
}

function StageStatusPill({
  completed,
  unsaved = false,
}: {
  completed: boolean;
  unsaved?: boolean;
}) {
  const tone = unsaved
    ? {
        backgroundColor: "var(--status-revision-required-bg)",
        color: "var(--status-revision-required-fg)",
        borderColor: "var(--status-border)",
      }
    : completed
      ? {
          backgroundColor: "var(--status-in-audit-bg)",
          color: "var(--status-in-audit-fg)",
          borderColor: "var(--status-border)",
        }
      : {
          backgroundColor: "var(--status-submitted-bg)",
          color: "var(--status-submitted-fg)",
          borderColor: "var(--status-border)",
        };

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-bold"
      style={tone}
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        style={{ flex: "none" }}
      >
        {unsaved ? (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5M12 16h.01" />
          </>
        ) : completed ? (
          <path d="M20 6 9 17l-5-5" />
        ) : (
          <circle cx="12" cy="12" r="9" />
        )}
      </svg>
      {unsaved ? "Belum disimpan" : completed ? "Selesai" : "Belum selesai"}
    </span>
  );
}

function ExportLinks({ urls }: { urls: { pdf: string; csv: string } }) {
  return (
    <>
      <ExportButton
        href={urls.pdf}
        label="Unduh PDF"
        busyLabel="Mengunduh PDF..."
      />
      <ExportButton
        href={urls.csv}
        label="Unduh CSV"
        busyLabel="Mengunduh CSV..."
      />
    </>
  );
}

function StageReadOnly({
  items,
  entries,
}: {
  items: AuditorTaskTemplateItem[];
  entries: AuditorTaskEntry[];
}) {
  if (items.length === 0) {
    return (
      <p className="mt-4 max-w-prose text-sm leading-6 text-muted">
        Belum ada indikator pada tahap ini.
      </p>
    );
  }

  const entryByIndicator = new Map(
    entries.map((entry) => [entry.indicatorId, entry]),
  );

  return (
    <ol className="mt-4 divide-y divide-line border-t border-line">
      {items.map((item) => {
        const entry = entryByIndicator.get(item.indicatorId);
        const value = entry?.valueNumeric ?? null;
        const finding = entry?.finding?.trim() ?? "";

        return (
          <li key={item.indicatorId} className="py-4">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start sm:gap-4">
              <IndicatorSummary item={item} />
              <IndicatorWeight weight={item.weight} />
            </div>
            <dl className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-sm font-semibold">Nilai</dt>
                <dd className="mt-0.5 tabular-nums">
                  {value === null
                    ? "Belum diisi"
                    : `${formatScore(value)} / 100`}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-semibold">Temuan</dt>
                <dd
                  className={`mt-0.5 whitespace-pre-line text-sm leading-6 ${
                    finding ? "" : "text-muted"
                  }`}
                >
                  {finding || "Belum diisi"}
                </dd>
              </div>
            </dl>
          </li>
        );
      })}
    </ol>
  );
}

interface StageFormProps {
  taskId: string;
  stage: number;
  items: AuditorTaskTemplateItem[];
  inputs: StageInputState;
  onInputsChange: (
    updater: (current: StageInputState) => StageInputState,
  ) => void;
  busy: boolean;
  busyKey: string | null;
  claimBusy: (key: string) => boolean;
  releaseBusy: () => void;
  onSaved: (stage: number, reportStatus: string) => Promise<void>;
}

function StageForm({
  taskId,
  stage,
  items,
  inputs,
  onInputsChange,
  busy,
  busyKey,
  claimBusy,
  releaseBusy,
  onSaved,
}: StageFormProps) {
  const stageBusyKey = `stage-${stage}`;
  const saving = busyKey === stageBusyKey;
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function clearError(key: string) {
    setErrors((current) => {
      if (!current[key]) {
        return current;
      }
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  function updateValue(indicatorId: string, value: string) {
    onInputsChange((current) => ({
      ...current,
      values: { ...current.values, [indicatorId]: value },
    }));
    clearError(valueErrorKey(indicatorId));
    setSuccess(null);
  }

  function validateValueOnBlur(indicatorId: string) {
    const message = validateStageValue(inputs.values[indicatorId] ?? "");
    const key = valueErrorKey(indicatorId);
    setErrors((current) => {
      if (message) {
        return current[key] === message
          ? current
          : { ...current, [key]: message };
      }
      if (!current[key]) {
        return current;
      }
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  function updateFinding(indicatorId: string, value: string) {
    onInputsChange((current) => ({
      ...current,
      findings: { ...current.findings, [indicatorId]: value },
    }));
    clearError(findingErrorKey(indicatorId));
    setSuccess(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) {
      return;
    }

    setFormError(null);
    setSuccess(null);

    const nextErrors: Record<string, string> = {};
    const payload: Array<{
      indicatorId: string;
      valueNumeric: number;
      finding?: string;
    }> = [];

    for (const item of items) {
      const rawValue = (inputs.values[item.indicatorId] ?? "").trim();
      const rawFinding = (inputs.findings[item.indicatorId] ?? "").trim();
      let valueValid = false;
      let parsedValue = 0;
      const valueError = validateStageValue(rawValue);

      if (valueError) {
        nextErrors[valueErrorKey(item.indicatorId)] = valueError;
      } else {
        valueValid = true;
        parsedValue = Number(rawValue);
      }

      let findingValid = true;
      if (rawFinding.length > 2000) {
        nextErrors[findingErrorKey(item.indicatorId)] =
          "Temuan maksimal 2000 karakter.";
        findingValid = false;
      }

      if (valueValid && findingValid) {
        payload.push({
          indicatorId: item.indicatorId,
          valueNumeric: parsedValue,
          ...(rawFinding ? { finding: rawFinding } : {}),
        });
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const firstId = firstStageErrorId(stage, items, nextErrors);
      if (firstId) {
        document.getElementById(firstId)?.focus();
      }
      return;
    }

    setErrors({});
    if (!claimBusy(stageBusyKey)) {
      return;
    }

    try {
      const result = await saveAuditorStage(taskId, stage, payload);
      setSuccess(`Tahap ${stage} tersimpan.`);
      await onSaved(stage, result.stage.reportStatus);
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        const mapped = mapStageServerErrors(error, items);
        setErrors(mapped);
        const general =
          error.fieldErrors.form?.[0] ?? error.fieldErrors.entries?.[0];
        if (general) {
          setFormError(general);
        } else if (Object.keys(mapped).length === 0) {
          setFormError(error.message);
        } else {
          setFormError(null);
        }
        const firstId = firstStageErrorId(stage, items, mapped);
        if (firstId) {
          document.getElementById(firstId)?.focus();
        }
      } else {
        setFormError(
          "Tahap gagal disimpan. Periksa koneksi lalu coba lagi.",
        );
      }
      setSuccess(null);
    } finally {
      releaseBusy();
    }
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      aria-busy={saving}
      className="mt-4"
    >
      {items.length === 0 ? (
        <p className="max-w-prose text-sm leading-6 text-muted">
          Tahap ini tidak memiliki indikator.
        </p>
      ) : (
        <>
          <div className="mt-4 max-w-prose text-sm leading-6 text-muted">
            <p className="font-semibold text-text">Panduan nilai</p>
            {VALUE_GUIDE.map((line) => (
              <p key={line}>{line}</p>
            ))}
            <p>Isian bebas 0-100. Tulis hasil ukur di Temuan.</p>
          </div>
          <ol className="divide-y divide-line border-t border-line">
          {items.map((item) => {
            const inputValueId = valueInputId(stage, item.indicatorId);
            const inputFindingId = findingInputId(stage, item.indicatorId);
            const valueError = errors[valueErrorKey(item.indicatorId)];
            const findingError = errors[findingErrorKey(item.indicatorId)];

            return (
              <li key={item.indicatorId} className="py-4">
                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start sm:gap-4">
                  <IndicatorSummary item={item} />
                  <IndicatorWeight weight={item.weight} />
                </div>
                <div className="mt-4 grid gap-4 break-words md:grid-cols-[12rem_minmax(0,1fr)]">
                  <Field
                    id={inputValueId}
                    label={`Nilai ${item.indicatorName}`}
                    error={valueError}
                    hint={VALUE_HINT}
                  >
                    <input
                      id={inputValueId}
                      name={inputValueId}
                      type="number"
                      min={0}
                      max={100}
                      step="any"
                      inputMode="decimal"
                      required
                      value={inputs.values[item.indicatorId] ?? ""}
                      disabled={busy}
                      aria-invalid={Boolean(valueError)}
                      aria-describedby={fieldDescribedBy(
                        inputValueId,
                        valueError,
                        VALUE_HINT,
                      )}
                      onChange={(event) =>
                        updateValue(item.indicatorId, event.target.value)
                      }
                      onBlur={() => validateValueOnBlur(item.indicatorId)}
                      className="input-control min-h-[72px] text-[2rem] font-extrabold tabular-nums"
                      placeholder="0"
                    />
                  </Field>
                  <Field
                    id={inputFindingId}
                    label={`Temuan ${item.indicatorName}`}
                    error={findingError}
                    hint={FINDING_HINT}
                  >
                    <textarea
                      id={inputFindingId}
                      name={inputFindingId}
                      rows={2}
                      value={inputs.findings[item.indicatorId] ?? ""}
                      disabled={busy}
                      aria-invalid={Boolean(findingError)}
                      aria-describedby={fieldDescribedBy(
                        inputFindingId,
                        findingError,
                        FINDING_HINT,
                      )}
                      onChange={(event) =>
                        updateFinding(item.indicatorId, event.target.value)
                      }
                      className="input-control"
                      placeholder="Tulis hasil ukur dan temuan"
                    />
                  </Field>
                </div>
              </li>
            );
          })}
          </ol>
        </>
      )}

      {formError && (
        <p className="alert alert-error mt-4" role="alert">
          {formError}
        </p>
      )}
      {success && (
        <p className="alert alert-success mt-4" role="status">
          {success}
        </p>
      )}

      <div className="mt-4">
        <button
          type="submit"
          className="btn-primary btn-progress"
          disabled={busy}
          aria-busy={saving}
        >
          <ProgressContent
            idleLabel={`Simpan Tahap ${stage}`}
            busyLabel="Menyimpan..."
            busy={saving}
          />
        </button>
      </div>
    </form>
  );
}

export function AuditorTaskDetailView({ taskId }: { taskId: string }) {
  return (
    <SessionGate allow="auditor-active">
      {(session) => (
        <AuditorTaskDetailContent
          taskId={taskId}
          user={session.user}
        />
      )}
    </SessionGate>
  );
}

function AuditorTaskDetailContent({
  taskId,
  user,
}: {
  taskId: string;
  user: AuthUser;
}) {
  const router = useRouter();
  const [task, setTask] = useState<AuditorTaskDetail | null>(null);
  const [loadState, setLoadState] = useState<
    "loading" | "error" | "blocked" | "ready"
  >("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [selectedStage, setSelectedStage] = useState<number | null>(null);
  const [stageDrafts, setStageDrafts] = useState<
    Record<number, StageInputState>
  >({});
  const allowUnloadRef = useRef(false);
  const [leaveConfirm, setLeaveConfirm] = useState<
    | { kind: "navigate"; href: string }
    | { kind: "logout" }
    | null
  >(null);
  const leaveReturnFocusRef = useRef<HTMLElement | null>(null);
  const leaveCancelRef = useRef<HTMLButtonElement>(null);
  const leaveResolverRef = useRef<((allow: boolean) => void) | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reloadError, setReloadError] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const busyRef = useRef(false);

  const [reviewError, setReviewError] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectReasonError, setRejectReasonError] = useState<string | null>(
    null,
  );
  const [rejectFormError, setRejectFormError] = useState<string | null>(null);

  const [resubmitError, setResubmitError] = useState<string | null>(null);
  const [publishConfirmOpen, setPublishConfirmOpen] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const publishButtonRef = useRef<HTMLButtonElement>(null);
  const publishSuccessRef = useRef<HTMLParagraphElement>(null);
  const [monitorConfirmOpen, setMonitorConfirmOpen] = useState(false);
  const monitorApproveButtonRef = useRef<HTMLButtonElement>(null);

  const [noteText, setNoteText] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [noteFormError, setNoteFormError] = useState<string | null>(null);

  const [decisionError, setDecisionError] = useState<string | null>(null);
  const [monitorRejectReason, setMonitorRejectReason] = useState("");
  const [
    monitorRejectReasonError,
    setMonitorRejectReasonError,
  ] = useState<string | null>(null);
  const [monitorRejectFormError, setMonitorRejectFormError] = useState<
    string | null
  >(null);

  useEffect(() => {
    let cancelled = false;
    fetchAuditorTask(taskId)
      .then((data) => {
        if (cancelled) {
          return;
        }
        setTask(data.task);
        setLoadState("ready");
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        if (isTerminalTaskError(error)) {
          setErrorMessage(error.message);
          setLoadState("blocked");
          return;
        }
        setErrorMessage(
          describeError(
            error,
            "Detail tugas gagal dimuat. Periksa koneksi lalu coba lagi.",
          ),
        );
        setLoadState("error");
      });

    return () => {
      cancelled = true;
    };
  }, [taskId, attempt]);

  useEffect(() => {
    if (notice === PUBLISH_SUCCESS_NOTICE) {
      publishSuccessRef.current?.focus();
    }
  }, [notice]);

  const templateItems = task?.template.items;
  const itemsByStage = useMemo(() => {
    const grouped = new Map<number, AuditorTaskTemplateItem[]>();
    if (!templateItems) {
      return grouped;
    }
    const sorted = [...templateItems].sort(
      (left, right) =>
        left.stage - right.stage ||
        left.zoneSortOrder - right.zoneSortOrder ||
        left.indicatorSortOrder - right.indicatorSortOrder,
    );
    for (const item of sorted) {
      const existing = grouped.get(item.stage);
      if (existing) {
        existing.push(item);
      } else {
        grouped.set(item.stage, [item]);
      }
    }
    return grouped;
  }, [templateItems]);

  const taskStages = task?.stages;
  const orderedStages = useMemo<AuditorTaskStage[]>(() => {
    if (!taskStages) {
      return [];
    }
    return [...taskStages]
      .filter(
        (stageInfo) => (itemsByStage.get(stageInfo.stage)?.length ?? 0) > 0,
      )
      .sort((left, right) => left.stage - right.stage);
  }, [taskStages, itemsByStage]);

  const savedStageInputs = useMemo(() => {
    const map = new Map<number, StageInputState>();
    if (!task) {
      return map;
    }
    for (const stageInfo of orderedStages) {
      const items = itemsByStage.get(stageInfo.stage) ?? EMPTY_ITEMS;
      map.set(stageInfo.stage, buildStageInputs(items, task.entries));
    }
    return map;
  }, [task, orderedStages, itemsByStage]);

  const canEditStages = Boolean(
    task &&
      task.role === "lead" &&
      (task.report.status === "in_audit" ||
        task.report.status === "revision_required"),
  );
  const dirtyStages = useMemo(() => {
    const dirty = new Set<number>();
    if (!canEditStages) {
      return dirty;
    }
    for (const stageInfo of orderedStages) {
      const draft = stageDrafts[stageInfo.stage];
      if (!draft) {
        continue;
      }
      const items = itemsByStage.get(stageInfo.stage) ?? EMPTY_ITEMS;
      const baseline =
        savedStageInputs.get(stageInfo.stage) ??
        buildStageInputs(items, task?.entries ?? []);
      if (!stageInputsEqual(draft, baseline, items)) {
        dirty.add(stageInfo.stage);
      }
    }
    return dirty;
  }, [
    canEditStages,
    orderedStages,
    stageDrafts,
    savedStageInputs,
    itemsByStage,
    task?.entries,
  ]);
  const hasUnsavedDrafts = dirtyStages.size > 0;

  useEffect(() => {
    if (!hasUnsavedDrafts) {
      return;
    }

    function handleBeforeUnload(event: BeforeUnloadEvent) {
      if (allowUnloadRef.current) {
        return;
      }
      event.preventDefault();
      event.returnValue = "";
    }

    function handleLinkClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }
      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) {
        return;
      }
      if (anchor.target && anchor.target !== "_self") {
        return;
      }
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#")) {
        return;
      }
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) {
        return;
      }
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search
      ) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      leaveReturnFocusRef.current = anchor;
      setLeaveConfirm({
        kind: "navigate",
        href: `${url.pathname}${url.search}${url.hash}`,
      });
    }

    window.addEventListener("beforeunload", handleBeforeUnload);
    document.addEventListener("click", handleLinkClick, true);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("click", handleLinkClick, true);
    };
  }, [hasUnsavedDrafts, router]);

  const scoreSnapshot = task?.scoreSnapshot ?? null;
  const scoreGroups = useMemo<
    Array<{ zoneName: string; items: AuditorTaskScoreItem[] }>
  >(() => {
    if (!scoreSnapshot) {
      return [];
    }
    const grouped = new Map<string, AuditorTaskScoreItem[]>();
    for (const item of scoreSnapshot.items) {
      const existing = grouped.get(item.zoneName);
      if (existing) {
        existing.push(item);
      } else {
        grouped.set(item.zoneName, [item]);
      }
    }
    return Array.from(grouped, ([zoneName, items]) => ({
      zoneName,
      items,
    }));
  }, [scoreSnapshot]);

  function updateStageDraft(
    stage: number,
    updater: (current: StageInputState) => StageInputState,
  ) {
    setStageDrafts((current) => {
      const items = itemsByStage.get(stage) ?? EMPTY_ITEMS;
      const baseline =
        savedStageInputs.get(stage) ??
        buildStageInputs(items, task?.entries ?? []);
      const previous = current[stage] ?? baseline;
      return { ...current, [stage]: updater(previous) };
    });
  }

  function clearStageDraft(stage: number) {
    setStageDrafts((current) => {
      if (!(stage in current)) {
        return current;
      }
      const next = { ...current };
      delete next[stage];
      return next;
    });
  }

  function claimBusy(key: string): boolean {
    if (busyRef.current) {
      return false;
    }
    busyRef.current = true;
    setBusyKey(key);
    return true;
  }

  function releaseBusy() {
    busyRef.current = false;
    setBusyKey(null);
  }

  async function reloadTask(): Promise<boolean> {
    setReloadError(null);
    try {
      const data = await fetchAuditorTask(taskId);
      setTask(data.task);
      setLoadState("ready");
      return true;
    } catch (error: unknown) {
      if (isTerminalTaskError(error)) {
        setErrorMessage(error.message);
        setTask(null);
        setLoadState("blocked");
      } else {
        setReloadError(
          describeError(
            error,
            "Data tugas gagal dimuat ulang. Periksa koneksi lalu coba lagi.",
          ),
        );
      }
      return false;
    }
  }

  async function handleReloadRetry() {
    if (!claimBusy("reload")) {
      return;
    }
    try {
      await reloadTask();
    } finally {
      releaseBusy();
    }
  }

  async function handleReviewAction(action: "start" | "accept") {
    const key = action === "start" ? "review-start" : "review-accept";
    if (!claimBusy(key)) {
      return;
    }
    setNotice(null);
    setReviewError(null);
    try {
      await reviewAuditorTask(taskId, { action });
      const loaded = await reloadTask();
      if (loaded) {
        setNotice(
          action === "start"
            ? "Peninjauan bukti dimulai. Status tugas menjadi Tinjau bukti."
            : "Laporan valid dan dilanjutkan ke audit. Status tugas menjadi Audit berjalan.",
        );
      }
    } catch (error: unknown) {
      setReviewError(
        describeError(
          error,
          "Tindakan tinjau gagal disimpan. Periksa koneksi lalu coba lagi.",
        ),
      );
    } finally {
      releaseBusy();
    }
  }

  async function handleReject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busyRef.current) {
      return;
    }
    setReviewError(null);
    setRejectFormError(null);

    const trimmed = rejectReason.trim();
    if (trimmed === "") {
      setRejectReasonError("Alasan penolakan wajib diisi.");
      document.getElementById("reject-reason")?.focus();
      return;
    }
    if (trimmed.length > 1000) {
      setRejectReasonError(
        "Alasan penolakan maksimal 1000 karakter.",
      );
      document.getElementById("reject-reason")?.focus();
      return;
    }

    setRejectReasonError(null);
    if (!claimBusy("review-reject")) {
      return;
    }
    setNotice(null);

    try {
      await reviewAuditorTask(taskId, { action: "reject", reason: trimmed });
      setRejectReason("");
      const loaded = await reloadTask();
      if (loaded) {
        setNotice("Laporan ditolak. Status tugas menjadi Ditolak.");
      }
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        const reasonMessage = error.fieldErrors.reason?.[0];
        if (reasonMessage) {
          setRejectReasonError(reasonMessage);
          document.getElementById("reject-reason")?.focus();
        } else {
          setRejectFormError(
            error.fieldErrors.form?.[0] ?? error.message,
          );
        }
      } else {
        setRejectFormError(
          "Laporan gagal ditolak. Periksa koneksi lalu coba lagi.",
        );
      }
    } finally {
      releaseBusy();
    }
  }

  async function handleResubmit() {
    if (hasUnsavedDrafts) {
      setNotice(null);
      setResubmitError(DRAFT_BLOCK_MESSAGE);
      return;
    }
    if (!claimBusy("resubmit")) {
      return;
    }
    setNotice(null);
    setResubmitError(null);
    try {
      await resubmitAuditorTask(taskId);
      const loaded = await reloadTask();
      if (loaded) {
        setNotice(
          "Hasil revisi dikirim ulang ke monitor. Status tugas menjadi Menunggu monitor.",
        );
      }
    } catch (error: unknown) {
      setResubmitError(
        describeError(
          error,
          "Hasil revisi gagal dikirim. Periksa koneksi lalu coba lagi.",
        ),
      );
    } finally {
      releaseBusy();
    }
  }

  async function handleAddNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busyRef.current) {
      return;
    }
    setNoteFormError(null);

    const trimmed = noteText.trim();
    if (trimmed === "") {
      setNoteError("Catatan monitoring wajib diisi.");
      document.getElementById("monitor-note")?.focus();
      return;
    }
    if (trimmed.length > 2000) {
      setNoteError("Catatan monitoring maksimal 2000 karakter.");
      document.getElementById("monitor-note")?.focus();
      return;
    }

    setNoteError(null);
    if (!claimBusy("monitor-note")) {
      return;
    }
    setNotice(null);

    try {
      await addAuditorMonitorNote(taskId, trimmed);
      setNoteText("");
      const loaded = await reloadTask();
      if (loaded) {
        setNotice("Catatan monitoring ditambahkan.");
      }
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        const fieldMessage = error.fieldErrors.note?.[0];
        if (fieldMessage) {
          setNoteError(fieldMessage);
          document.getElementById("monitor-note")?.focus();
        } else {
          setNoteFormError(error.fieldErrors.form?.[0] ?? error.message);
        }
      } else {
        setNoteFormError(
          "Catatan monitoring gagal ditambahkan. Periksa koneksi lalu coba lagi.",
        );
      }
    } finally {
      releaseBusy();
    }
  }

  async function handleApprove() {
    if (!claimBusy("monitor-approve")) {
      return;
    }
    setNotice(null);
    setDecisionError(null);
    try {
      await decideAuditorMonitor(taskId, { decision: "approve" });
      setMonitorConfirmOpen(false);
      const loaded = await reloadTask();
      if (loaded) {
        setNotice(MONITOR_PUBLISH_SUCCESS_NOTICE);
      }
    } catch (error: unknown) {
      setDecisionError(
        describeError(
          error,
          "Keputusan monitor gagal disimpan. Periksa koneksi lalu coba lagi.",
        ),
      );
    } finally {
      releaseBusy();
    }
  }

  async function handleMonitorReject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busyRef.current) {
      return;
    }
    setDecisionError(null);
    setMonitorRejectFormError(null);

    const trimmed = monitorRejectReason.trim();
    if (trimmed === "") {
      setMonitorRejectReasonError(
        "Alasan permintaan revisi wajib diisi.",
      );
      document.getElementById("monitor-reject-reason")?.focus();
      return;
    }
    if (trimmed.length > 1000) {
      setMonitorRejectReasonError(
        "Alasan permintaan revisi maksimal 1000 karakter.",
      );
      document.getElementById("monitor-reject-reason")?.focus();
      return;
    }

    setMonitorRejectReasonError(null);
    setMonitorConfirmOpen(false);
    if (!claimBusy("monitor-reject")) {
      return;
    }
    setNotice(null);

    try {
      await decideAuditorMonitor(taskId, {
        decision: "reject",
        reason: trimmed,
      });
      setMonitorRejectReason("");
      const loaded = await reloadTask();
      if (loaded) {
        setNotice(
          "Permintaan revisi dikirim ke lead. Status tugas menjadi Perlu revisi.",
        );
      }
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        const fieldMessage = error.fieldErrors.reason?.[0];
        if (fieldMessage) {
          setMonitorRejectReasonError(fieldMessage);
          document.getElementById("monitor-reject-reason")?.focus();
        } else {
          setMonitorRejectFormError(
            error.fieldErrors.form?.[0] ?? error.message,
          );
        }
      } else {
        setMonitorRejectFormError(
          "Permintaan revisi gagal dikirim. Periksa koneksi lalu coba lagi.",
        );
      }
    } finally {
      releaseBusy();
    }
  }

  async function handleStageSaved(stage: number, nextStatus: string) {
    const previousStatus = task?.report.status;
    const loaded = await reloadTask();
    if (loaded) {
      clearStageDraft(stage);
    }
    setPublishConfirmOpen(false);
    setPublishError(null);
    if (loaded && previousStatus && nextStatus !== previousStatus) {
      setNotice(
        `Tahap ${stage} tersimpan. Status tugas menjadi ${reportStatusLabel(
          nextStatus as ReportStatus,
        )}.`,
      );
    }
  }

  async function handlePublish() {
    if (hasUnsavedDrafts) {
      setNotice(null);
      setPublishConfirmOpen(false);
      setPublishError(DRAFT_BLOCK_MESSAGE);
      return;
    }
    if (!claimBusy("publish")) {
      return;
    }
    setNotice(null);
    setPublishError(null);
    try {
      await publishAuditorTask(taskId);
      setPublishConfirmOpen(false);
      const loaded = await reloadTask();
      if (loaded) {
        setNotice(PUBLISH_SUCCESS_NOTICE);
      }
    } catch (error: unknown) {
      setPublishError(
        describeError(
          error,
          "Skor gagal diterbitkan. Periksa koneksi lalu coba lagi.",
        ),
      );
    } finally {
      releaseBusy();
    }
  }

  const busy = busyKey !== null;

  const reportCreatedLabel = formatDateTime(
    task?.report.createdAt ?? null,
  );
  const assignedAtLabel = formatDateTime(task?.createdAt ?? null);
  const startedAtLabel = formatDateTime(task?.startedAt ?? null);
  const auditFinished =
    task?.report.status === "pending_monitor" ||
    task?.report.status === "published";
  const completedAtLabel = auditFinished
    ? formatDateTime(task?.completedAt ?? null)
    : null;
  const monitorApprovedAtLabel = formatDateTime(
    task?.monitorApprovedAt ?? null,
  );
  const publishedAtLabel = formatDateTime(
    task?.scoreSnapshot?.publishedAt ?? null,
  );
  const allStagesCompleted =
    orderedStages.length > 0 &&
    orderedStages.every((stageInfo) => stageInfo.completed);
  const incompleteStageCount = orderedStages.filter(
    (stageInfo) => !stageInfo.completed,
  ).length;
  const entryByIndicator = new Map(
    (task?.entries ?? []).map((entry) => [entry.indicatorId, entry]),
  );
  const draftItems = (task?.template.items ?? []).map((item) => {
    const entry = entryByIndicator.get(item.indicatorId);
    return {
      ...item,
      score: entry?.valueNumeric ?? null,
      finding: entry?.finding?.trim() ?? "",
    };
  });
  const canPublish =
    Boolean(task) &&
    task?.role === "lead" &&
    !task?.monitorRequired &&
    task?.report.status === "in_audit" &&
    allStagesCompleted &&
    !task?.scoreSnapshot;
  const activeStage =
    orderedStages.find((stageInfo) => stageInfo.stage === selectedStage) ??
    orderedStages.find((stageInfo) => !stageInfo.completed) ??
    orderedStages[0] ??
    null;
  const activeStageItems = activeStage
    ? (itemsByStage.get(activeStage.stage) ?? EMPTY_ITEMS)
    : EMPTY_ITEMS;
  const activeStageInputs = activeStage
    ? (stageDrafts[activeStage.stage] ??
      savedStageInputs.get(activeStage.stage) ??
      buildStageInputs(activeStageItems, task?.entries ?? []))
    : { values: {}, findings: {} };
  const completedStageCount = orderedStages.filter(
    (stageInfo) => stageInfo.completed,
  ).length;
  const displayedScore = task?.scoreSnapshot
    ? task.scoreSnapshot.totalScore
    : (task?.scorePreview?.finalScore ?? null);
  const displayedCategory =
    displayedScore !== null ? scoreCategory(displayedScore) : null;
  const capReason = task?.scoreSnapshot
    ? task.scoreSnapshot.capReason
    : (task?.scorePreview?.capReason ?? null);

  function beforeLogout(): Promise<boolean> {
    if (!hasUnsavedDrafts) {
      return Promise.resolve(true);
    }
    leaveReturnFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const { promise, resolve } = Promise.withResolvers<boolean>();
    leaveResolverRef.current = resolve;
    setLeaveConfirm({ kind: "logout" });
    return promise;
  }

  function handleLeaveCancel() {
    const resolver = leaveResolverRef.current;
    leaveResolverRef.current = null;
    setLeaveConfirm(null);
    resolver?.(false);
  }

  function handleLeaveContinue() {
    const pending = leaveConfirm;
    if (!pending) {
      return;
    }
    const resolver = leaveResolverRef.current;
    leaveResolverRef.current = null;
    allowUnloadRef.current = true;
    setLeaveConfirm(null);
    if (pending.kind === "logout") {
      resolver?.(true);
    } else {
      router.push(pending.href);
    }
  }

  function handleLogoutFailure() {
    allowUnloadRef.current = false;
  }

  return (
    <AuditorLayout
      beforeLogout={beforeLogout}
      onLogoutError={handleLogoutFailure}
      active="tugas"
      kicker={
        task
          ? `${task.institution.name}, ${task.report.locationDetail}. Anda ${
              task.role === "lead" ? "lead auditor" : "monitor"
            }.`
          : "Area auditor"
      }
      title={task ? task.report.description : "Detail tugas audit"}
      description={
        task
          ? `${task.institution.address}, ${task.institution.city} · Versi template ${task.template.versionNumber}`
          : "Tinjau bukti laporan, jalankan seluruh tahap audit, dan ikuti keputusan monitor."
      }
      user={user}
    >
      <div className="space-y-6">
        {leaveConfirm && (
          <ModalDialog
            labelledBy="leave-confirm-title"
            onClose={handleLeaveCancel}
            returnFocusRef={leaveReturnFocusRef}
            initialFocusRef={leaveCancelRef}
            panelClassName="surface-panel w-full max-w-md p-5 text-text"
          >
            <h2
              id="leave-confirm-title"
              className="text-lg font-extrabold tracking-[-0.02em]"
            >
              {UNSAVED_LEAVE_MESSAGE}
            </h2>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                ref={leaveCancelRef}
                type="button"
                className="btn-secondary"
                onClick={handleLeaveCancel}
              >
                Batal
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={handleLeaveContinue}
              >
                Tinggalkan halaman
              </button>
            </div>
          </ModalDialog>
        )}
        {loadState !== "blocked" && (
          <div>
            <Link
              href="/auditor/tugas"
              className="btn-secondary btn-small"
            >
              Kembali ke daftar tugas
            </Link>
          </div>
        )}

        {notice && notice !== PUBLISH_SUCCESS_NOTICE && (
          <p
            className="alert alert-success flex items-start gap-2"
            role="status"
          >
            {notice === MONITOR_PUBLISH_SUCCESS_NOTICE && (
              <SuccessCheckmark className="mt-0.5" />
            )}
            <span>{notice}</span>
          </p>
        )}

        {reloadError && (
          <div className="space-y-3">
            <p className="alert alert-error" role="alert">
              {reloadError}
            </p>
            <button
              type="button"
              className="btn-secondary"
              onClick={handleReloadRetry}
              disabled={busy}
            >
              {busyKey === "reload" ? "Memuat ulang..." : "Coba lagi"}
            </button>
          </div>
        )}

        {loadState === "loading" && (
          <p role="status" className="text-muted">
            Memuat tugas audit...
          </p>
        )}

        {loadState === "blocked" && (
          <div className="surface-panel p-5 sm:p-6">
            <p className="alert alert-error" role="alert">
              {errorMessage}
            </p>
            <p className="mt-3 max-w-prose text-sm leading-6 text-muted">
              Tugas ini tidak tersedia untuk akun Anda. Kembali ke daftar tugas
              untuk memilih penugasan lain.
            </p>
            <div className="mt-4">
              <Link href="/auditor/tugas" className="btn-secondary">
                Kembali ke daftar tugas
              </Link>
            </div>
          </div>
        )}

        {loadState === "error" && (
          <div className="surface-panel p-5 sm:p-6">
            <p className="alert alert-error" role="alert">
              {errorMessage}
            </p>
            <div className="mt-4">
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
          </div>
        )}

        {loadState === "ready" && task && (
          <>
            {task.role === "lead" &&
              (task.report.status === "assigned" ||
                task.report.status === "in_review") && (
                <section
                  aria-labelledby="review-action-title"
                  className="surface-panel p-5 sm:p-6"
                >
                  <h2
                    id="review-action-title"
                    className="text-xl font-extrabold tracking-[-0.02em]"
                  >
                    Tinjau bukti laporan
                  </h2>
                  <p className="mt-2 max-w-prose text-sm leading-6 text-muted">
                    {task.report.status === "assigned"
                      ? "Mulai peninjauan untuk membuka bukti dan menilai apakah laporan layak diaudit."
                      : "Tentukan apakah laporan valid untuk dilanjutkan ke audit atau tolak dengan alasan yang jelas."}
                  </p>

                  {reviewError && (
                    <p className="alert alert-error mt-4" role="alert">
                      {reviewError}
                    </p>
                  )}

                  {task.report.status === "assigned" ? (
                    <div className="mt-5">
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => handleReviewAction("start")}
                        disabled={busy}
                      >
                        {busyKey === "review-start"
                          ? "Memproses..."
                          : "Mulai tinjau bukti"}
                      </button>
                    </div>
                  ) : (
                    <div className="mt-5 space-y-6">
                      <div>
                        <button
                          type="button"
                          className="btn-primary"
                          onClick={() => handleReviewAction("accept")}
                          disabled={busy}
                        >
                          {busyKey === "review-accept"
                            ? "Memproses..."
                            : "Valid, lanjut ke audit"}
                        </button>
                      </div>

                      <form
                        noValidate
                        onSubmit={handleReject}
                        aria-busy={busyKey === "review-reject"}
                        className="border-t border-line pt-5"
                      >
                        <Field
                          id="reject-reason"
                          label="Alasan penolakan laporan"
                          error={rejectReasonError ?? undefined}
                          hint={REJECT_REASON_HINT}
                        >
                          <textarea
                            id="reject-reason"
                            name="reject-reason"
                            rows={4}
                            required
                            value={rejectReason}
                            disabled={busy}
                            aria-invalid={Boolean(rejectReasonError)}
                            aria-describedby={fieldDescribedBy(
                              "reject-reason",
                              rejectReasonError ?? undefined,
                              REJECT_REASON_HINT,
                            )}
                            onChange={(event) => {
                              setRejectReason(event.target.value);
                              if (rejectReasonError) {
                                setRejectReasonError(null);
                              }
                            }}
                            className="input-control"
                            placeholder="Tulis alasan penolakan laporan"
                          />
                        </Field>
                        {rejectFormError && (
                          <p className="alert alert-error mt-3" role="alert">
                            {rejectFormError}
                          </p>
                        )}
                        <div className="mt-4">
                          <button
                            type="submit"
                            className="btn-secondary"
                            disabled={busy}
                          >
                            {busyKey === "review-reject"
                              ? "Menolak laporan..."
                              : "Tolak laporan"}
                          </button>
                        </div>
                      </form>
                    </div>
                  )}
                </section>
              )}

            {task.report.status === "revision_required" && (
              <section
                aria-labelledby="revision-title"
                className="rounded-xl border border-[color:var(--status-revision-required-fg)] bg-[var(--status-revision-required-bg)] p-5 text-[var(--status-revision-required-fg)] sm:p-6"
              >
                <h2
                  id="revision-title"
                  className="text-xl font-extrabold tracking-[-0.02em]"
                >
                  Revisi diminta monitor
                </h2>
                <p className="mt-2 max-w-prose text-sm leading-6">
                  Monitor meminta perbaikan hasil audit. Perbarui tahap audit
                  yang tersedia sesuai catatan monitoring, lalu kirim ulang
                  hasil ke monitor.
                </p>
                {task.role === "lead" && !allStagesCompleted && (
                  <p className="mt-3 max-w-prose text-sm leading-6">
                    Selesaikan dan simpan semua tahap terlebih dahulu sebelum
                    mengirim ulang. Tahap yang belum selesai:{" "}
                    {incompleteStageCount}.
                  </p>
                )}
                {task.role === "lead" && task.revisionReasons.length > 0 && (
                  <div className="mt-4 border-t border-line pt-4">
                    <h3 className="text-lg font-extrabold">
                      Alasan revisi monitor
                    </h3>
                    <ol className="mt-2 space-y-3">
                      {[...task.revisionReasons]
                        .sort(
                          (left, right) =>
                            new Date(right.createdAt).getTime() -
                            new Date(left.createdAt).getTime(),
                        )
                        .map((revision) => {
                          const revisionTime = formatDateTime(
                            revision.createdAt,
                          );
                          return (
                            <li
                              key={revision.id}
                              className="border-t border-line pt-3 first:border-t-0 first:pt-0"
                            >
                              <p className="text-sm text-muted">
                                {revisionTime
                                  ? `${revisionTime} WITA`
                                  : "Waktu revisi tidak tersedia"}
                              </p>
                              <p className="mt-1 max-w-prose whitespace-pre-line text-sm leading-6 font-semibold">
                                {revision.reason}
                              </p>
                            </li>
                          );
                        })}
                    </ol>
                  </div>
                )}
                {task.role === "lead" && allStagesCompleted && (
                  <div className="mt-4 space-y-3">
                    {resubmitError && (
                      <p className="alert alert-error" role="alert">
                        {resubmitError}
                      </p>
                    )}
                    {hasUnsavedDrafts && (
                      <p
                        id="resubmit-draft-warning"
                        role="status"
                        className="max-w-prose text-sm leading-6 font-semibold text-[color:var(--status-revision-required-fg)]"
                      >
                        {DRAFT_BLOCK_MESSAGE}
                      </p>
                    )}
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={handleResubmit}
                      disabled={busy || hasUnsavedDrafts}
                      aria-describedby={
                        hasUnsavedDrafts
                          ? "resubmit-draft-warning"
                          : undefined
                      }
                    >
                      {busyKey === "resubmit"
                        ? "Mengirim..."
                        : "Kirim ulang ke monitor"}
                    </button>
                  </div>
                )}
              </section>
            )}

            <section aria-labelledby="stages-title">
              <h2 id="stages-title" className="sr-only">
                Tahap audit
              </h2>
              <p className="max-w-prose text-sm leading-6 text-muted">
                Master checklist versi {task.template.versionNumber} berlaku
                untuk tugas ini.{" "}
                {canEditStages
                  ? "Pilih tahap, isi nilai dan temuan, lalu simpan."
                  : "Nilai dan temuan ditampilkan hanya baca sesuai peran dan status tugas."}
              </p>

              <div
                role="group"
                aria-label="Pilih tahap audit"
                className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-3"
              >
                {orderedStages.map((stageInfo) => {
                  const items =
                    itemsByStage.get(stageInfo.stage) ?? EMPTY_ITEMS;
                  if (items.length === 0) {
                    return null;
                  }
                  const isActive = activeStage?.stage === stageInfo.stage;
                  const isDirty = dirtyStages.has(stageInfo.stage);
                  const scoreEntry =
                    items.length === 1
                      ? entryByIndicator.get(items[0].indicatorId)
                      : undefined;
                  const stageSummary = isDirty
                    ? "Belum disimpan"
                    : stageInfo.completed
                      ? items.length === 1 &&
                        scoreEntry?.valueNumeric != null
                        ? `Selesai, nilai ${formatScoreValue(scoreEntry.valueNumeric)}`
                        : "Selesai"
                      : isActive
                        ? "Sedang diisi"
                        : "Belum diisi";

                  return (
                    <button
                      key={stageInfo.stage}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setSelectedStage(stageInfo.stage)}
                      className={`flex min-h-[76px] w-full items-center gap-3.5 rounded-xl border-2 bg-surface p-4 text-left motion-full:transition-[color,background-color,border-color] ${
                        isActive
                          ? "border-primary"
                          : "border-input-line hover:border-primary"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`grid h-8 w-8 flex-none place-items-center rounded-full border-2 text-sm font-bold ${
                          stageInfo.completed
                            ? "border-[color:var(--status-published-bg)] bg-[color:var(--status-published-bg)] text-[color:var(--status-published-fg)]"
                            : isActive
                              ? "border-primary text-primary"
                              : "border-input-line text-text"
                        }`}
                      >
                        {stageInfo.completed ? (
                          <svg
                            width="1rem"
                            height="1rem"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M20 6 9 17l-5-5" />
                          </svg>
                        ) : (
                          stageInfo.stage
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-bold">
                          Tahap {stageInfo.stage}
                        </span>
                        <span
                          className={`mt-0.5 block text-xs leading-snug ${
                            isDirty
                              ? "font-semibold text-[color:var(--status-revision-required-fg)]"
                              : "text-muted"
                          }`}
                        >
                          {stageSummary}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <div className="mt-8 flex flex-wrap items-start gap-8">
              <section
                aria-labelledby="active-stage-title"
                className="surface-panel min-w-0 flex-[1.5_1_440px] p-5 sm:p-7"
              >
                {activeStage ? (
                  <>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2
                          id="active-stage-title"
                          className="text-[1.375rem] leading-tight font-extrabold tracking-[-0.02em]"
                        >
                          Tahap {activeStage.stage}
                        </h2>
                        <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
                          {activeStageItems.length === 1
                            ? activeStageItems[0].zoneName
                            : `Isi nilai dan temuan untuk ${activeStageItems.length} indikator pada tahap ini.`}
                          {activeStage.completed && (
                            <>
                              {" "}
                              Selesai{" "}
                              {formatDateTime(activeStage.completedAt ?? null)
                                ? `${formatDateTime(activeStage.completedAt ?? null)} WITA`
                                : "sesuai catatan audit"}
                              .
                            </>
                          )}
                        </p>
                      </div>
                      <StageStatusPill
                        completed={activeStage.completed}
                        unsaved={dirtyStages.has(activeStage.stage)}
                      />
                    </div>

                    {activeStageItems.length === 0 ? (
                      <p className="mt-5 max-w-prose text-sm leading-6 text-muted">
                        Tahap ini belum memiliki indikator pada template yang
                        berlaku.
                      </p>
                    ) : canEditStages ? (
                      <StageForm
                        key={activeStage.stage}
                        taskId={task.id}
                        stage={activeStage.stage}
                        items={activeStageItems}
                        inputs={activeStageInputs}
                        onInputsChange={(updater) =>
                          updateStageDraft(activeStage.stage, updater)
                        }
                        busy={busy}
                        busyKey={busyKey}
                        claimBusy={claimBusy}
                        releaseBusy={releaseBusy}
                        onSaved={handleStageSaved}
                      />
                    ) : (
                      <StageReadOnly
                        items={activeStageItems}
                        entries={task.entries}
                      />
                    )}
                  </>
                ) : (
                  <p className="max-w-prose text-sm leading-6 text-muted">
                    Belum ada tahap audit berindikator pada tugas ini.
                  </p>
                )}
              </section>

              <aside
                aria-label="Skor dan bukti laporan"
                className="min-w-0 flex-[1_1_320px]"
              >
                <h2 className="text-[1.375rem] leading-tight font-extrabold tracking-[-0.02em]">
                  {task.scoreSnapshot ? "Skor terbit" : "Skor sementara"}
                </h2>
                <p className="mt-3 text-[clamp(3.5rem,8vw,5.5rem)] leading-[0.9] font-extrabold tracking-[-0.05em] tabular-nums">
                  {displayedScore !== null
                    ? formatScoreValue(displayedScore)
                    : "0"}
                </p>
                <div className="mt-6">
                  <ScoreTape score={displayedScore ?? 0} height={40} />
                </div>
                <p role="status" className="mt-3 text-muted">
                  {displayedScore === null
                    ? "Belum ada nilai tersimpan."
                    : displayedCategory
                      ? `Kategori ${displayedCategory.label}.`
                      : ""}{" "}
                  {task.scoreSnapshot
                    ? "Skor sudah diterbitkan."
                    : `${completedStageCount} dari ${orderedStages.length} tahap selesai.`}
                </p>
                {capReason && (
                  <p className="mt-3 max-w-prose text-sm leading-6 font-semibold">
                    {capReason}
                  </p>
                )}

                {notice === PUBLISH_SUCCESS_NOTICE ? (
                  <p
                    ref={publishSuccessRef}
                    tabIndex={-1}
                    className="alert alert-success mt-5 flex items-start gap-2"
                  >
                    <SuccessCheckmark className="mt-0.5" />
                    <span>{notice}</span>
                  </p>
                ) : canPublish && (
                  <div className="mt-5 space-y-3">
                    <button
                      ref={publishButtonRef}
                      type="button"
                      className="btn-primary w-full"
                      onClick={() => {
                        setPublishError(null);
                        setPublishConfirmOpen(true);
                      }}
                      disabled={busy || hasUnsavedDrafts}
                      aria-describedby={
                        hasUnsavedDrafts
                          ? "publish-draft-warning"
                          : undefined
                      }
                    >
                      Terbitkan skor
                    </button>
                    {hasUnsavedDrafts && (
                      <p
                        id="publish-draft-warning"
                        role="status"
                        className="max-w-prose text-sm leading-6 font-semibold text-[color:var(--status-revision-required-fg)]"
                      >
                        {DRAFT_BLOCK_MESSAGE}
                      </p>
                    )}
                    {!publishConfirmOpen && publishError && (
                      <p className="alert alert-error" role="alert">
                        {publishError}
                      </p>
                    )}
                    {publishConfirmOpen && (
                      <PublishConfirmPanel
                        titleId="publish-confirm-title"
                        error={publishError}
                        busy={busyKey === "publish"}
                        busyLabel="Menerbitkan..."
                        capReason={capReason}
                        disabled={hasUnsavedDrafts}
                        blockedMessage={
                          hasUnsavedDrafts
                            ? DRAFT_BLOCK_MESSAGE
                            : undefined
                        }
                        returnFocusRef={publishButtonRef}
                        onConfirm={handlePublish}
                        onCancel={() => {
                          setPublishConfirmOpen(false);
                          setPublishError(null);
                        }}
                      />
                    )}
                  </div>
                )}

                {task.scoreSnapshot && (
                  <p className="mt-5">
                    <StatusBadge status="published" />
                  </p>
                )}

                <h2 className="mt-9 text-[1.375rem] leading-tight font-extrabold tracking-[-0.02em]">
                  Bukti laporan
                </h2>
                {task.report.media.length === 0 ? (
                  <p className="mt-3 max-w-prose text-sm leading-6 text-muted">
                    Laporan ini tidak menyertakan bukti media.
                  </p>
                ) : (
                  <ul className="mt-3.5 flex flex-col gap-5">
                    {task.report.media.map((media, index) => (
                      <li key={media.id} className="min-w-0">
                        <div className="aspect-video overflow-hidden rounded-lg border border-line bg-track">
                          <img
                            src={media.url}
                            alt={`Bukti laporan ${index + 1}: ${media.originalName}`}
                            width={320}
                            height={180}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-contain"
                          />
                        </div>
                        <p className="mt-2 break-words text-sm text-muted">
                          {media.originalName}
                        </p>
                        <a
                          href={media.url}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Buka bukti ${media.originalName}`}
                          className="btn-secondary btn-small mt-2"
                        >
                          Buka bukti
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </aside>
            </div>

            <section
              aria-labelledby="task-report-title"
              className="surface-panel p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
                <div className="min-w-0">
                  <p className="kicker">Tugas audit</p>
                  <h2
                    id="task-report-title"
                    className="mt-2 text-xl font-extrabold tracking-[-0.02em] break-words"
                  >
                    {task.institution.name}
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-muted break-words">
                    {task.institution.address}, {task.institution.city}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatePill tone="neutral">
                    Peran: {task.role === "lead" ? "Lead" : "Monitor"}
                  </StatePill>
                  <StatusBadge status={task.report.status} />
                </div>
              </div>

              <div className="pt-5">
                <h3 className="text-lg font-extrabold">Laporan masyarakat</h3>
                <p className="mt-2 max-w-prose whitespace-pre-line break-words">
                  {task.report.description}
                </p>
                <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                  <div className="flex min-w-0 flex-wrap gap-x-1">
                    <dt className="text-muted">Lokasi:</dt>
                    <dd className="min-w-0 break-words">
                      {task.report.locationDetail}
                    </dd>
                  </div>
                  <div className="flex gap-x-1">
                    <dt className="text-muted">Dukungan:</dt>
                    <dd className="tabular-nums">
                      {task.report.upvoteCount}
                    </dd>
                  </div>
                  <div className="flex gap-x-1">
                    <dt className="text-muted">Dibuat:</dt>
                    <dd>
                      {reportCreatedLabel
                        ? `${reportCreatedLabel} WITA`
                        : "Belum tercatat"}
                    </dd>
                  </div>
                </dl>
                <p className="mt-3 max-w-prose text-sm leading-6 text-muted">
                  Identitas pelapor tidak ditampilkan di area auditor.
                </p>

                {task.report.status === "rejected" && (
                  <div className="alert alert-error mt-4" role="status">
                    <p className="font-semibold">Laporan ditolak</p>
                    <p className="mt-1 whitespace-pre-line">
                      Alasan:{" "}
                      {task.report.rejectionReason?.trim()
                        ? task.report.rejectionReason
                        : "Alasan penolakan tidak tercatat."}
                    </p>
                  </div>
                )}
              </div>
            </section>

            <section
              aria-labelledby="assignment-title"
              className="surface-panel p-5 sm:p-6"
            >
              <h2
                id="assignment-title"
                className="text-xl font-extrabold tracking-[-0.02em]"
              >
                Penugasan audit
              </h2>
              <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <dt className="text-sm text-muted">Lead auditor</dt>
                  <dd className="mt-0.5 font-semibold">
                    {task.leadAuditor.fullName}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-muted">Monitor</dt>
                  <dd className="mt-0.5 font-semibold">
                    {task.monitorAuditor?.fullName ?? "Tidak ditugaskan"}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-muted">Versi template</dt>
                  <dd className="mt-0.5 font-semibold">
                    Versi {task.template.versionNumber}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-muted">Monitor wajib</dt>
                  <dd className="mt-0.5">
                    {task.monitorRequired ? "Ya" : "Tidak"}
                  </dd>
                </div>
                {task.revisionCount > 0 && (
                  <div>
                    <dt className="text-sm text-muted">Jumlah revisi</dt>
                    <dd className="mt-0.5 tabular-nums">
                      {task.revisionCount}
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="text-sm text-muted">Ditugaskan</dt>
                  <dd className="mt-0.5">
                    {assignedAtLabel
                      ? `${assignedAtLabel} WITA`
                      : "Belum tercatat"}
                  </dd>
                </div>
                {startedAtLabel && (
                  <div>
                    <dt className="text-sm text-muted">Mulai tinjau</dt>
                    <dd className="mt-0.5">{startedAtLabel} WITA</dd>
                  </div>
                )}
                {completedAtLabel && (
                  <div>
                    <dt className="text-sm text-muted">Selesai audit</dt>
                    <dd className="mt-0.5">{completedAtLabel} WITA</dd>
                  </div>
                )}
                {monitorApprovedAtLabel && (
                  <div>
                    <dt className="text-sm text-muted">Disetujui monitor</dt>
                    <dd className="mt-0.5">{monitorApprovedAtLabel} WITA</dd>
                  </div>
                )}
              </dl>
            </section>

            {canPublish && (
              <section
                aria-labelledby="publish-title"
                className="surface-panel p-5 sm:p-6"
              >
                <p className="kicker">Publikasi skor</p>
                <h2
                  id="publish-title"
                  className="mt-2 text-xl font-extrabold tracking-[-0.02em]"
                >
                  Ringkasan nilai indikator
                </h2>
                <p className="mt-2 max-w-prose text-sm leading-6 text-muted">
                  Semua tahap audit sudah selesai disimpan. Periksa ringkasan
                  nilai di bawah, lalu terbitkan lewat tombol Terbitkan skor
                  di panel samping.
                </p>

                <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-y border-line py-4 text-sm text-muted">
                  <p>
                    {draftItems.length} indikator dari{" "}
                    {orderedStages.length} tahap berindikator
                  </p>
                  <p>Versi template {task.template.versionNumber}</p>
                </div>

                <ol
                  aria-label="Ringkasan nilai indikator"
                  className="mt-4 divide-y divide-line border-b border-line"
                >
                  {draftItems.map((item) => (
                    <li
                      key={item.indicatorId}
                      className="grid gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-4"
                    >
                      <div className="min-w-0">
                        <p className="text-sm text-muted">{item.zoneName}</p>
                        <p className="mt-0.5 font-semibold break-words">
                          {item.indicatorName}
                        </p>
                        {item.finding && (
                          <p className="mt-1 max-w-prose whitespace-pre-line text-sm leading-6 text-muted">
                            Temuan: {item.finding}
                          </p>
                        )}
                      </div>
                      <p className="text-sm tabular-nums sm:text-right">
                        Nilai{" "}
                        {item.score !== null
                          ? `${formatScore(item.score)} / 100`
                          : "belum diisi"}{" "}
                        · Bobot {formatWeight(item.weight)}
                      </p>
                    </li>
                  ))}
                </ol>

              </section>
            )}

            <section
              aria-labelledby="monitor-notes-title"
              className="surface-panel p-5 sm:p-6"
            >
              <h2
                id="monitor-notes-title"
                className="text-xl font-extrabold tracking-[-0.02em]"
              >
                Catatan monitoring
              </h2>
              <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
                Monitor dapat mencatat temuan selama audit tanpa mengubah nilai
                atau temuan lead.
              </p>

              {task.monitorNotes.length === 0 ? (
                <p className="mt-4 max-w-prose text-sm leading-6 text-muted">
                  Monitor belum menambahkan catatan untuk tugas ini.
                </p>
              ) : (
                <ol
                  aria-label="Catatan monitoring"
                  className="mt-4 divide-y divide-line border-t border-line"
                >
                  {task.monitorNotes.map((note) => {
                    const noteTime = formatDateTime(note.createdAt);

                    return (
                      <li key={note.id} className="py-4">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <p className="font-semibold">
                            {note.author.fullName}
                          </p>
                          <p className="text-sm text-muted">
                            {noteTime
                              ? `${noteTime} WITA`
                              : "Waktu tidak tercatat"}
                          </p>
                        </div>
                        <p className="mt-2 max-w-prose whitespace-pre-line text-sm leading-6">
                          {note.note}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              )}

              {task.role === "monitor" &&
                (task.report.status === "published" ||
                task.report.status === "rejected" ? (
                  <p className="mt-4 max-w-prose border-t border-line pt-5 text-sm leading-6 text-muted">
                    Form catatan monitoring ditutup karena laporan sudah{" "}
                    {task.report.status === "published"
                      ? "diterbitkan"
                      : "ditolak"}
                    .
                  </p>
                ) : (
                  <form
                    noValidate
                    onSubmit={handleAddNote}
                    aria-busy={busyKey === "monitor-note"}
                    className="mt-5 border-t border-line pt-5"
                  >
                    <Field
                      id="monitor-note"
                      label="Catatan monitoring"
                      error={noteError ?? undefined}
                      hint={NOTE_HINT}
                    >
                      <textarea
                        id="monitor-note"
                        name="monitor-note"
                        rows={3}
                        required
                        value={noteText}
                        disabled={busy}
                        aria-invalid={Boolean(noteError)}
                        aria-describedby={fieldDescribedBy(
                          "monitor-note",
                          noteError ?? undefined,
                          NOTE_HINT,
                        )}
                        onChange={(event) => {
                          setNoteText(event.target.value);
                          if (noteError) {
                            setNoteError(null);
                          }
                        }}
                        className="input-control"
                        placeholder="Tulis catatan untuk hasil audit ini"
                      />
                    </Field>
                    {noteFormError && (
                      <p className="alert alert-error mt-3" role="alert">
                        {noteFormError}
                      </p>
                    )}
                    <div className="mt-4">
                      <button
                        type="submit"
                        className="btn-primary"
                        disabled={busy}
                      >
                        {busyKey === "monitor-note"
                          ? "Menyimpan catatan..."
                          : "Tambah catatan monitoring"}
                      </button>
                    </div>
                  </form>
                ))}
            </section>

            {task.report.status === "pending_monitor" && (
              <section
                aria-labelledby="monitor-decision-title"
                className="surface-panel p-5 sm:p-6"
              >
                <h2
                  id="monitor-decision-title"
                  className="text-xl font-extrabold tracking-[-0.02em]"
                >
                  Keputusan monitor
                </h2>

                {task.role === "lead" ? (
                  <p className="mt-3 rounded-lg border border-[color:var(--status-pending-monitor-fg)] bg-[var(--status-pending-monitor-bg)] px-4 py-3 text-sm leading-6 font-semibold text-[var(--status-pending-monitor-fg)]">
                    Menunggu keputusan monitor. Hasil audit akan diterbitkan
                    setelah monitor menyetujui.
                  </p>
                ) : (
                  <>
                    <p className="mt-2 max-w-prose text-sm leading-6 text-muted">
                      Periksa bukti, nilai, temuan, dan catatan monitoring.
                      Setujui untuk menerbitkan skor atau minta revisi dengan
                      alasan yang jelas.
                    </p>

                    {decisionError && !monitorConfirmOpen && (
                      <p className="alert alert-error mt-4" role="alert">
                        {decisionError}
                      </p>
                    )}

                    <div className="mt-5">
                      <button
                        ref={monitorApproveButtonRef}
                        type="button"
                        className="btn-primary"
                        onClick={() => {
                          setDecisionError(null);
                          setMonitorConfirmOpen(true);
                        }}
                        disabled={busy}
                      >
                        Setujui dan terbitkan skor
                      </button>
                      {monitorConfirmOpen && (
                        <PublishConfirmPanel
                          titleId="monitor-publish-confirm-title"
                          error={decisionError}
                          busy={busyKey === "monitor-approve"}
                          busyLabel="Menerbitkan..."
                          capReason={capReason}
                          returnFocusRef={monitorApproveButtonRef}
                          onConfirm={handleApprove}
                          onCancel={() => {
                            setMonitorConfirmOpen(false);
                            setDecisionError(null);
                          }}
                        />
                      )}
                    </div>

                    <form
                      noValidate
                      onSubmit={handleMonitorReject}
                      aria-busy={busyKey === "monitor-reject"}
                      className="mt-6 border-t border-line pt-5"
                    >
                      <Field
                        id="monitor-reject-reason"
                        label="Alasan permintaan revisi"
                        error={monitorRejectReasonError ?? undefined}
                        hint={MONITOR_REASON_HINT}
                      >
                        <textarea
                          id="monitor-reject-reason"
                          name="monitor-reject-reason"
                          rows={4}
                          required
                          value={monitorRejectReason}
                          disabled={busy}
                          aria-invalid={Boolean(monitorRejectReasonError)}
                          aria-describedby={fieldDescribedBy(
                            "monitor-reject-reason",
                            monitorRejectReasonError ?? undefined,
                            MONITOR_REASON_HINT,
                          )}
                          onChange={(event) => {
                            setMonitorRejectReason(event.target.value);
                            if (monitorRejectReasonError) {
                              setMonitorRejectReasonError(null);
                            }
                          }}
                          className="input-control"
                          placeholder="Tulis bagian audit yang perlu diperbaiki"
                        />
                      </Field>
                      {monitorRejectFormError && (
                        <p className="alert alert-error mt-3" role="alert">
                          {monitorRejectFormError}
                        </p>
                      )}
                      <div className="mt-4">
                        <button
                          type="submit"
                          className="btn-secondary"
                          disabled={busy}
                        >
                          {busyKey === "monitor-reject"
                            ? "Mengirim permintaan revisi..."
                            : "Minta revisi"}
                        </button>
                      </div>
                    </form>
                  </>
                )}
              </section>
            )}

            {task.scoreSnapshot && (
              <section
                aria-labelledby="published-result-title"
                className="surface-panel p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
                  <div className="min-w-0">
                    <p className="kicker">Hasil terbit</p>
                    <h2
                      id="published-result-title"
                      className="mt-2 text-xl font-extrabold tracking-[-0.02em]"
                    >
                      Rincian hasil terbit
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      {publishedAtLabel
                        ? `Diterbitkan ${publishedAtLabel} WITA`
                        : "Tanggal publikasi tidak tercatat"}
                    </p>
                  </div>
                </div>

                {scoreGroups.length === 0 ? (
                  <p className="mt-5 max-w-prose text-sm leading-6 text-muted">
                    Snapshot skor tidak memuat rincian indikator.
                  </p>
                ) : (
                  <div className="mt-5 space-y-6">
                    {scoreGroups.map((group) => (
                      <div key={group.zoneName}>
                        <h3 className="text-lg font-extrabold">
                          {group.zoneName}
                        </h3>
                        <ol className="mt-2 divide-y divide-line border-y border-line">
                          {group.items.map((item) => (
                            <li key={item.indicatorId} className="py-3">
                              <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                                <p className="min-w-0 font-semibold break-words">
                                  {item.indicatorName}
                                </p>
                                <p className="text-sm tabular-nums">
                                  Nilai {formatScore(item.score)} / 100
                                  <span className="ml-3 text-muted">
                                    Bobot {formatWeight(item.weight)}
                                  </span>
                                </p>
                              </div>
                              <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
                                Temuan:{" "}
                                {item.finding?.trim()
                                  ? item.finding
                                  : "Tidak ada temuan tercatat."}
                              </p>
                            </li>
                          ))}
                        </ol>
                      </div>
                    ))}
                  </div>
                )}

                {task.exportUrls && (
                  <div className="mt-6 flex flex-wrap gap-3 border-t border-line pt-5">
                    <ExportLinks urls={task.exportUrls} />
                  </div>
                )}
              </section>
            )}

            {task.exportUrls && !task.scoreSnapshot && (
              <section
                aria-labelledby="exports-title"
                className="surface-panel p-5 sm:p-6"
              >
                <h2
                  id="exports-title"
                  className="text-xl font-extrabold tracking-[-0.02em]"
                >
                  Unduhan hasil audit
                </h2>
                <div className="mt-4 flex flex-wrap gap-3">
                  <ExportLinks urls={task.exportUrls} />
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </AuditorLayout>
  );
}
