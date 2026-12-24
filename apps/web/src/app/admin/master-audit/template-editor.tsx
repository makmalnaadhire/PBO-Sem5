"use client";

import { useState } from "react";
import { Field, fieldDescribedBy } from "@/components/form-field";
import { StatePill } from "@/components/state-pill";
import { ApiError } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import {
  publishChecklistDraft,
  saveChecklistDraft,
} from "@/lib/master-audit";
import {
  TEMPLATE_STATUS_LABEL,
  formatWeight,
  formatWeightInput,
} from "@/lib/master-audit-format";
import type {
  DraftWeightInput,
  MasterAuditOverview,
} from "@/lib/types";

const STAGE_HINT = "Pilih Tahap 1 sampai 4.";
const WEIGHT_HINT =
  "Contoh: 25. Bobot 0 sampai 1000000, boleh desimal; total bobot harus lebih dari 0.";

interface ActiveRow {
  zoneId: string;
  zoneName: string;
  indicatorId: string;
  indicatorName: string;
  indicatorDescription: string | null;
  sortOrder: number;
}

function buildActiveRows(overview: MasterAuditOverview): ActiveRow[] {
  return overview.zones
    .filter((zone) => zone.isActive)
    .flatMap((zone) =>
      zone.indicators
        .filter((indicator) => indicator.isActive)
        .map((indicator) => ({
          zoneId: zone.id,
          zoneName: zone.name,
          indicatorId: indicator.id,
          indicatorName: indicator.name,
          indicatorDescription: indicator.description,
          sortOrder: indicator.sortOrder,
        })),
    );
}

function buildInitialStages(
  rows: ActiveRow[],
  overview: MasterAuditOverview,
): Record<string, string> {
  const draftStages = new Map(
    overview.draftVersion?.items.map((item) => [
      item.indicatorId,
      item.stage,
    ]) ?? [],
  );
  const activeStages = new Map(
    overview.activeVersion?.items.map((item) => [
      item.indicatorId,
      item.stage,
    ]) ?? [],
  );
  const result: Record<string, string> = {};
  for (const row of rows) {
    const value =
      draftStages.get(row.indicatorId) ??
      activeStages.get(row.indicatorId) ??
      1;
    result[row.indicatorId] = String(value);
  }
  return result;
}

function buildInitialWeights(
  rows: ActiveRow[],
  overview: MasterAuditOverview,
): Record<string, string> {
  const draftWeights = new Map(
    overview.draftVersion?.items.map((item) => [
      item.indicatorId,
      item.weight,
    ]) ?? [],
  );
  const activeWeights = new Map(
    overview.activeVersion?.items.map((item) => [
      item.indicatorId,
      item.weight,
    ]) ?? [],
  );
  const result: Record<string, string> = {};
  for (const row of rows) {
    const value =
      draftWeights.get(row.indicatorId) ??
      activeWeights.get(row.indicatorId) ??
      1;
    result[row.indicatorId] = formatWeightInput(value);
  }
  return result;
}

export function TemplateEditor({
  overview,
  onChanged,
}: {
  overview: MasterAuditOverview;
  onChanged: (notice: string) => void;
}) {
  const activeRows = buildActiveRows(overview);
  const [weights, setWeights] = useState<Record<string, string>>(() =>
    buildInitialWeights(activeRows, overview),
  );
  const [stages, setStages] = useState<Record<string, string>>(() =>
    buildInitialStages(activeRows, overview),
  );
  const [notes, setNotes] = useState(overview.draftVersion?.notes ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"save" | "publish" | null>(null);

  function clearFieldError(key: string) {
    setErrors((current) => {
      if (!current[key]) {
        return current;
      }
      const updated = { ...current };
      delete updated[key];
      return updated;
    });
  }

  function applyApiError(error: unknown) {
    if (error instanceof ApiError) {
      const nextErrors: Record<string, string> = {};
      let generalMessage: string | null = null;
      for (const [field, messages] of Object.entries(error.fieldErrors)) {
        const message = messages[0];
        if (!message) {
          continue;
        }
        if (field === "notes") {
          nextErrors["template-notes"] = message;
          continue;
        }
        if (field.startsWith("items.")) {
          const parts = field.split(".");
          const index = Number(parts[1]);
          const row = Number.isInteger(index) ? activeRows[index] : undefined;
          if (row) {
            const key =
              parts[2] === "stage"
                ? `stage-${row.indicatorId}`
                : `weight-${row.indicatorId}`;
            nextErrors[key] = message;
          } else {
            generalMessage = message;
          }
          continue;
        }
        if (field === "items" || field === "form") {
          generalMessage = message;
        }
      }
      setErrors(nextErrors);
      setActionError(generalMessage ?? error.message);
      return;
    }
    setActionError(
      "Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.",
    );
  }

  function collectItems(): {
    items: DraftWeightInput[];
    notesValue: string;
  } | null {
    setActionError(null);
    const nextErrors: Record<string, string> = {};
    const items: DraftWeightInput[] = [];
    let total = 0;

    if (activeRows.length === 0) {
      nextErrors.form =
        "Belum ada indikator aktif. Tambahkan zona dan indikator aktif sebelum menyusun bobot.";
    }

    for (const row of activeRows) {
      const fieldKey = `weight-${row.indicatorId}`;
      const stageKey = `stage-${row.indicatorId}`;
      const raw = (weights[row.indicatorId] ?? "").trim();
      const stageRaw = (stages[row.indicatorId] ?? "1").trim();
      const stageValue = Number(stageRaw);
      const stageValid =
        Number.isInteger(stageValue) && stageValue >= 1 && stageValue <= 4;
      if (!stageValid) {
        nextErrors[stageKey] = "Tahap audit harus di antara 1 dan 4.";
      }

      if (raw === "") {
        nextErrors[fieldKey] = "Bobot wajib diisi.";
        continue;
      }
      const parsed = Number(raw);
      if (!Number.isFinite(parsed)) {
        nextErrors[fieldKey] = "Bobot harus berupa angka yang valid.";
      } else if (parsed < 0) {
        nextErrors[fieldKey] = "Bobot tidak boleh negatif.";
      } else if (parsed > 1_000_000) {
        nextErrors[fieldKey] = "Bobot maksimal 1000000.";
      } else if (stageValid) {
        items.push({
          indicatorId: row.indicatorId,
          weight: parsed,
          stage: stageValue,
        });
        total += parsed;
      }
    }

    const notesValue = notes.trim();
    if (notesValue.length > 1000) {
      nextErrors["template-notes"] = "Catatan template maksimal 1000 karakter.";
    }

    if (
      activeRows.length > 0 &&
      Object.keys(nextErrors).length === 0 &&
      total <= 0
    ) {
      nextErrors.form = "Total bobot template harus lebih dari 0.";
    }

    setErrors(nextErrors);

    const errorKeys = Object.keys(nextErrors);
    if (errorKeys.length > 0) {
      const firstWeightError = errorKeys.find((key) =>
        key.startsWith("weight-"),
      );
      if (firstWeightError) {
        document.getElementById(firstWeightError)?.focus();
      }
      return null;
    }

    return { items, notesValue };
  }

  async function handleSave() {
    const prepared = collectItems();
    if (!prepared) {
      return;
    }
    setBusy("save");
    try {
      const saved = await saveChecklistDraft({
        notes: prepared.notesValue,
        items: prepared.items,
      });
      onChanged(`Draft template versi ${saved.versionNumber} disimpan.`);
    } catch (error: unknown) {
      applyApiError(error);
    } finally {
      setBusy(null);
    }
  }

  async function handlePublish() {
    const prepared = collectItems();
    if (!prepared) {
      return;
    }
    setBusy("publish");
    try {
      await saveChecklistDraft({
        notes: prepared.notesValue,
        items: prepared.items,
      });
      const published = await publishChecklistDraft();
      onChanged(
        `Template versi ${published.versionNumber} diterbitkan sebagai versi aktif.`,
      );
    } catch (error: unknown) {
      applyApiError(error);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mt-6 space-y-10">
      <div>
        <h3 className="font-serif text-lg">Bobot untuk versi berikutnya</h3>
        <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
          {overview.activeVersion
            ? `Versi aktif saat ini v${overview.activeVersion.versionNumber} dengan ${overview.activeVersion.itemCount} indikator dan total bobot ${formatWeight(overview.activeVersion.totalWeight)}.`
            : "Belum ada versi template aktif."}
          {overview.draftVersion
            ? ` Draft tersimpan v${overview.draftVersion.versionNumber}.`
            : ""}
        </p>

        {activeRows.length === 0 ? (
          <div className="surface-panel mt-4 p-5">
            <p className="font-semibold">Belum ada indikator aktif.</p>
            <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
              Tambahkan zona dan indikator aktif pada bagian Zona dan indikator
              sebelum menyusun bobot template.
            </p>
          </div>
        ) : (
          <ul
            aria-label="Bobot indikator untuk template baru"
            className="mt-4 divide-y divide-line border-y border-line"
          >
            {activeRows.map((row) => {
              const inputId = `weight-${row.indicatorId}`;
              const stageId = `stage-${row.indicatorId}`;
              const error = errors[inputId];
              const stageError = errors[stageId];
              return (
                <li
                  key={row.indicatorId}
                  className="grid gap-3 py-4 md:grid-cols-[minmax(0,1fr)_9rem_12rem] md:items-start"
                >
                  <div className="min-w-0">
                    <p className="font-semibold">{row.indicatorName}</p>
                    <p className="mt-0.5 text-sm text-muted">
                      {row.zoneName}, urutan {row.sortOrder}
                    </p>
                    {row.indicatorDescription && (
                      <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
                        {row.indicatorDescription}
                      </p>
                    )}
                  </div>
                  <Field
                    id={stageId}
                    label="Tahap"
                    error={stageError}
                    hint={STAGE_HINT}
                  >
                    <select
                      id={stageId}
                      name={stageId}
                      value={stages[row.indicatorId] ?? "1"}
                      disabled={busy !== null}
                      aria-invalid={Boolean(stageError)}
                      aria-describedby={fieldDescribedBy(
                        stageId,
                        stageError,
                        STAGE_HINT,
                      )}
                      onChange={(event) => {
                        setStages((current) => ({
                          ...current,
                          [row.indicatorId]: event.target.value,
                        }));
                        clearFieldError(stageId);
                      }}
                      className="input-control"
                    >
                      {[1, 2, 3, 4].map((stage) => (
                        <option key={stage} value={stage}>
                          Tahap {stage}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field
                    id={inputId}
                    label="Bobot"
                    error={error}
                    hint={WEIGHT_HINT}
                  >
                    <input
                      id={inputId}
                      name={inputId}
                      type="number"
                      min={0}
                      max={1000000}
                      step={0.01}
                      inputMode="decimal"
                      value={weights[row.indicatorId] ?? ""}
                      disabled={busy !== null}
                      aria-invalid={Boolean(error)}
                      aria-describedby={fieldDescribedBy(
                        inputId,
                        error,
                        WEIGHT_HINT,
                      )}
                      onChange={(event) => {
                        setWeights((current) => ({
                          ...current,
                          [row.indicatorId]: event.target.value,
                        }));
                        clearFieldError(inputId);
                      }}
                      className="input-control"
                      placeholder="0"
                    />
                  </Field>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-5">
          <Field
            id="template-notes"
            label="Catatan versi (opsional)"
            error={errors["template-notes"]}
            hint="Maksimal 1000 karakter. Catatan tampil di riwayat template."
          >
            <textarea
              id="template-notes"
              name="notes"
              rows={2}
              value={notes}
              disabled={busy !== null}
              aria-invalid={Boolean(errors["template-notes"])}
              aria-describedby={fieldDescribedBy(
                "template-notes",
                errors["template-notes"],
                "Maksimal 1000 karakter. Catatan tampil di riwayat template.",
              )}
              onChange={(event) => {
                setNotes(event.target.value);
                clearFieldError("template-notes");
              }}
              className="input-control resize-y"
              placeholder="Alasan perubahan atau cakupan versi"
            />
          </Field>
        </div>

        {(actionError || errors.form) && (
          <p className="alert alert-error mt-4" role="alert">
            {actionError ?? errors.form}
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="btn-secondary"
            onClick={handleSave}
            disabled={busy !== null || activeRows.length === 0}
          >
            {busy === "save" ? "Menyimpan draft..." : "Simpan draft"}
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={handlePublish}
            disabled={busy !== null || activeRows.length === 0}
          >
            {busy === "publish" ? "Menerbitkan versi..." : "Terbitkan versi"}
          </button>
        </div>
        <p className="mt-2 max-w-prose text-sm leading-6 text-muted">
          Menerbitkan versi menyimpan bobot yang tampil dan mengarsipkan versi
          aktif sebelumnya. Versi lama tetap tersimpan untuk audit yang sudah
          berjalan.
        </p>
      </div>

      <div>
        <h3 className="font-serif text-lg">Riwayat versi template</h3>
        {overview.versions.length === 0 ? (
          <p className="mt-2 max-w-prose text-sm leading-6 text-muted">
            Belum ada versi template. Simpan draft lalu terbitkan untuk membentuk
            versi pertama yang dapat dipakai audit baru.
          </p>
        ) : (
          <ol
            aria-label="Riwayat versi template"
            className="mt-3 divide-y divide-line border-y border-line"
          >
            {overview.versions.map((version) => {
              const date = formatDateTime(
                version.activatedAt ?? version.createdAt,
              );
              return (
                <li
                  key={version.id}
                  className="grid gap-2 py-4 md:grid-cols-[auto_minmax(0,1fr)_auto] md:items-start md:gap-4"
                >
                  <span className="font-serif text-xl leading-none text-accent tabular-nums">
                    V{String(version.versionNumber).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatePill
                        tone={
                          version.status === "active"
                            ? "info"
                            : version.status === "draft"
                              ? "warning"
                              : "archived"
                        }
                      >
                        {TEMPLATE_STATUS_LABEL[version.status]}
                      </StatePill>
                      <span className="text-sm text-muted">
                        {version.itemCount} indikator
                      </span>
                    </div>
                    {version.notes && (
                      <p className="mt-2 max-w-prose text-sm leading-6">
                        {version.notes}
                      </p>
                    )}
                    {date && (
                      <p className="mt-1 text-sm text-muted">
                        {version.activatedAt ? "Diaktifkan" : "Dibuat"} {date}{" "}
                        WITA
                      </p>
                    )}
                  </div>
                  <div className="md:text-right">
                    <p className="text-sm text-muted">Total bobot</p>
                    <p className="font-semibold tabular-nums">
                      {formatWeight(version.totalWeight)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}
