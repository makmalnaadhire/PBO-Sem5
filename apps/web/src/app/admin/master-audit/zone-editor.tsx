"use client";

import { useState, type FormEvent } from "react";
import { Field, fieldDescribedBy } from "@/components/form-field";
import { ApiError } from "@/lib/api";
import { StatePill } from "@/components/state-pill";
import {
  createIndicator,
  createZone,
  updateIndicator,
  updateZone,
} from "@/lib/master-audit";
import type { IndicatorAdmin, ZoneAdmin } from "@/lib/types";

const SORT_HINT =
  "Contoh: 10. Bilangan bulat 0 sampai 9999; angka kecil tampil lebih dulu.";
const SORT_ERROR =
  "Urutan tampil harus bilangan bulat 0 sampai 9999; angka kecil tampil lebih dulu.";

function parseSortOrder(value: string): {
  sortOrder?: number;
  error?: string;
} {
  const trimmed = value.trim();
  if (trimmed === "") {
    return {};
  }
  const parsed = Number(trimmed);
  if (
    !Number.isFinite(parsed) ||
    !Number.isInteger(parsed) ||
    parsed < 0 ||
    parsed > 9999
  ) {
    return { error: SORT_ERROR };
  }
  return { sortOrder: parsed };
}

function mapApiError(
  error: unknown,
  fields: string[],
): { errors: Record<string, string>; message: string | null } {
  if (error instanceof ApiError) {
    const errors: Record<string, string> = {};
    for (const field of fields) {
      const message = error.fieldErrors[field]?.[0];
      if (message) {
        errors[field] = message;
      }
    }
    return {
      errors,
      message:
        error.fieldErrors.form?.[0] ??
        (Object.keys(errors).length === 0 ? error.message : null),
    };
  }
  return {
    errors: {},
    message: "Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.",
  };
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}

function ZoneCreateForm({
  onCreated,
}: {
  onCreated: (notice: string) => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const sort = parseSortOrder(sortOrder);
    if (sort.error) {
      setErrors({ sortOrder: sort.error });
      return;
    }

    setSubmitting(true);
    try {
      const created = await createZone({
        name: name.trim(),
        description: description.trim(),
        ...(sort.sortOrder !== undefined ? { sortOrder: sort.sortOrder } : {}),
      });
      setName("");
      setDescription("");
      setSortOrder("");
      setErrors({});
      setSubmitting(false);
      onCreated(`Zona "${created.name}" ditambahkan.`);
    } catch (error: unknown) {
      const mapped = mapApiError(error, ["name", "description", "sortOrder"]);
      setErrors(mapped.errors);
      setFormError(mapped.message);
      setSubmitting(false);
    }
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      aria-busy={submitting}
      className="mt-4 grid gap-4 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.5fr)_10rem] md:items-start"
    >
      <Field id="zone-new-name" label="Nama zona" error={errors.name}>
        <input
          id="zone-new-name"
          name="name"
          type="text"
          required
          value={name}
          disabled={submitting}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={fieldDescribedBy("zone-new-name", errors.name)}
          onChange={(event) => {
            setName(event.target.value);
            setErrors((current) => ({ ...current, name: "" }));
          }}
          className="input-control"
          placeholder="Contoh: Zona Parkir"
        />
      </Field>

      <Field id="zone-new-description" label="Deskripsi" error={errors.description}>
        <input
          id="zone-new-description"
          name="description"
          type="text"
          value={description}
          disabled={submitting}
          aria-invalid={Boolean(errors.description)}
          aria-describedby={fieldDescribedBy(
            "zone-new-description",
            errors.description,
          )}
          onChange={(event) => {
            setDescription(event.target.value);
            setErrors((current) => ({ ...current, description: "" }));
          }}
          className="input-control"
          placeholder="Cakupan area yang dinilai"
        />
      </Field>

      <Field
        id="zone-new-sort"
        label="Urutan tampil"
        error={errors.sortOrder}
        hint={SORT_HINT}
      >
        <input
          id="zone-new-sort"
          name="sortOrder"
          type="number"
          min={0}
          max={9999}
          step={1}
          inputMode="numeric"
          value={sortOrder}
          disabled={submitting}
          aria-invalid={Boolean(errors.sortOrder)}
          aria-describedby={fieldDescribedBy(
            "zone-new-sort",
            errors.sortOrder,
            SORT_HINT,
          )}
          onChange={(event) => {
            setSortOrder(event.target.value);
            setErrors((current) => ({ ...current, sortOrder: "" }));
          }}
          className="input-control"
          placeholder="0"
        />
      </Field>

      {formError && (
        <p className="alert alert-error md:col-span-3" role="alert">
          {formError}
        </p>
      )}

      <div className="md:col-span-3">
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? "Menambahkan..." : "Tambah zona"}
        </button>
      </div>
    </form>
  );
}

function IndicatorCreateForm({
  zoneId,
  onCreated,
  onCancel,
}: {
  zoneId: string;
  onCreated: (notice: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState("");
  const [isCritical, setIsCritical] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const prefix = `indicator-new-${zoneId}`;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const sort = parseSortOrder(sortOrder);
    if (sort.error) {
      setErrors({ sortOrder: sort.error });
      return;
    }

    setSubmitting(true);
    try {
      const created = await createIndicator(zoneId, {
        name: name.trim(),
        description: description.trim(),
        isCritical,
        ...(sort.sortOrder !== undefined ? { sortOrder: sort.sortOrder } : {}),
      });
      setSubmitting(false);
      onCreated(`Indikator "${created.name}" ditambahkan.`);
    } catch (error: unknown) {
      const mapped = mapApiError(error, ["name", "description", "sortOrder"]);
      setErrors(mapped.errors);
      setFormError(mapped.message);
      setSubmitting(false);
    }
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      aria-busy={submitting}
      className="mt-4 grid gap-4 border-t border-line pt-4 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)_10rem] md:items-start"
    >
      <Field id={`${prefix}-name`} label="Nama indikator" error={errors.name}>
        <input
          id={`${prefix}-name`}
          name="name"
          type="text"
          required
          value={name}
          disabled={submitting}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={fieldDescribedBy(`${prefix}-name`, errors.name)}
          onChange={(event) => {
            setName(event.target.value);
            setErrors((current) => ({ ...current, name: "" }));
          }}
          className="input-control"
          placeholder="Contoh: Lebar jalur masuk"
        />
      </Field>

      <Field
        id={`${prefix}-description`}
        label="Deskripsi"
        error={errors.description}
      >
        <input
          id={`${prefix}-description`}
          name="description"
          type="text"
          value={description}
          disabled={submitting}
          aria-invalid={Boolean(errors.description)}
          aria-describedby={fieldDescribedBy(
            `${prefix}-description`,
            errors.description,
          )}
          onChange={(event) => {
            setDescription(event.target.value);
            setErrors((current) => ({ ...current, description: "" }));
          }}
          className="input-control"
          placeholder="Hal yang diperiksa auditor"
        />
      </Field>

      <Field
        id={`${prefix}-sort`}
        label="Urutan tampil"
        error={errors.sortOrder}
        hint={SORT_HINT}
      >
        <input
          id={`${prefix}-sort`}
          name="sortOrder"
          type="number"
          min={0}
          max={9999}
          step={1}
          inputMode="numeric"
          value={sortOrder}
          disabled={submitting}
          aria-invalid={Boolean(errors.sortOrder)}
          aria-describedby={fieldDescribedBy(
            `${prefix}-sort`,
            errors.sortOrder,
            SORT_HINT,
          )}
          onChange={(event) => {
            setSortOrder(event.target.value);
            setErrors((current) => ({ ...current, sortOrder: "" }));
          }}
          className="input-control"
          placeholder="0"
        />
      </Field>

      <label className="flex items-center gap-2 text-sm font-semibold md:col-span-3">
        <input
          type="checkbox"
          checked={isCritical}
          disabled={submitting}
          onChange={(event) => setIsCritical(event.target.checked)}
          className="accent-[var(--accent)]"
        />
        Syarat kritis (nilai di bawah 30 membatasi skor akhir maksimal 49)
      </label>

      {formError && (
        <p className="alert alert-error md:col-span-3" role="alert">
          {formError}
        </p>
      )}

      <div className="flex flex-wrap gap-3 md:col-span-3">
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? "Menambahkan..." : "Simpan indikator"}
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={onCancel}
          disabled={submitting}
        >
          Batal
        </button>
      </div>
    </form>
  );
}

function IndicatorRow({
  indicator,
  zoneName,
  onChanged,
}: {
  indicator: IndicatorAdmin;
  zoneName: string;
  onChanged: (notice: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(indicator.name);
  const [description, setDescription] = useState(indicator.description ?? "");
  const [sortOrder, setSortOrder] = useState(String(indicator.sortOrder));
  const [isCritical, setIsCritical] = useState(indicator.isCritical);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"save" | "toggle" | null>(null);
  const prefix = `indicator-${indicator.id}`;

  function startEdit() {
    setName(indicator.name);
    setDescription(indicator.description ?? "");
    setSortOrder(String(indicator.sortOrder));
    setIsCritical(indicator.isCritical);
    setErrors({});
    setFormError(null);
    setEditing(true);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const sort = parseSortOrder(sortOrder);
    if (sort.error) {
      setErrors({ sortOrder: sort.error });
      return;
    }

    setBusy("save");
    try {
      const updated = await updateIndicator(indicator.id, {
        name: name.trim(),
        description: description.trim(),
        sortOrder: sort.sortOrder ?? 0,
        isCritical,
      });
      setBusy(null);
      setEditing(false);
      onChanged(`Indikator "${updated.name}" diperbarui.`);
    } catch (error: unknown) {
      const mapped = mapApiError(error, ["name", "description", "sortOrder"]);
      setErrors(mapped.errors);
      setFormError(mapped.message);
      setBusy(null);
    }
  }

  async function handleToggle() {
    setFormError(null);
    setBusy("toggle");
    try {
      const updated = await updateIndicator(indicator.id, {
        isActive: !indicator.isActive,
      });
      setBusy(null);
      onChanged(
        updated.isActive
          ? `Indikator "${updated.name}" diaktifkan.`
          : `Indikator "${updated.name}" dinonaktifkan dan keluar dari template baru.`,
      );
    } catch (error: unknown) {
      setFormError(
        errorMessage(
          error,
          "Status indikator gagal diubah. Periksa koneksi lalu coba lagi.",
        ),
      );
      setBusy(null);
    }
  }

  return (
    <li className="py-4">
      {editing ? (
        <form
          noValidate
          onSubmit={handleSave}
          aria-busy={busy === "save"}
          className="grid gap-4 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)_10rem] md:items-start"
        >
          <Field id={`${prefix}-name`} label="Nama indikator" error={errors.name}>
            <input
              id={`${prefix}-name`}
              type="text"
              required
              value={name}
              disabled={busy !== null}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={fieldDescribedBy(`${prefix}-name`, errors.name)}
              onChange={(event) => {
                setName(event.target.value);
                setErrors((current) => ({ ...current, name: "" }));
              }}
              className="input-control"
            />
          </Field>
          <Field
            id={`${prefix}-description`}
            label="Deskripsi"
            error={errors.description}
          >
            <input
              id={`${prefix}-description`}
              type="text"
              value={description}
              disabled={busy !== null}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={fieldDescribedBy(
                `${prefix}-description`,
                errors.description,
              )}
              onChange={(event) => {
                setDescription(event.target.value);
                setErrors((current) => ({ ...current, description: "" }));
              }}
              className="input-control"
            />
          </Field>
          <Field
            id={`${prefix}-sort`}
            label="Urutan tampil"
            error={errors.sortOrder}
            hint={SORT_HINT}
          >
            <input
              id={`${prefix}-sort`}
              type="number"
              min={0}
              max={9999}
              step={1}
              inputMode="numeric"
              value={sortOrder}
              disabled={busy !== null}
              aria-invalid={Boolean(errors.sortOrder)}
              aria-describedby={fieldDescribedBy(
                `${prefix}-sort`,
                errors.sortOrder,
                SORT_HINT,
              )}
              onChange={(event) => {
                setSortOrder(event.target.value);
                setErrors((current) => ({ ...current, sortOrder: "" }));
              }}
              className="input-control"
            />
          </Field>

          <label className="flex items-center gap-2 text-sm font-semibold md:col-span-3">
            <input
              type="checkbox"
              checked={isCritical}
              disabled={busy !== null}
              onChange={(event) => setIsCritical(event.target.checked)}
              className="accent-[var(--accent)]"
            />
            Syarat kritis (nilai di bawah 30 membatasi skor akhir maksimal 49)
          </label>

          {formError && (
            <p className="alert alert-error md:col-span-3" role="alert">
              {formError}
            </p>
          )}

          <div className="flex flex-wrap gap-3 md:col-span-3">
            <button
              type="submit"
              className="btn-primary"
              disabled={busy !== null}
            >
              {busy === "save" ? "Menyimpan..." : "Simpan perubahan"}
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setEditing(false)}
              disabled={busy !== null}
            >
              Batal
            </button>
          </div>
        </form>
      ) : (
        <>
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
            <div className="min-w-0">
              <p className="font-semibold">{indicator.name}</p>
              <p className="mt-0.5 text-sm text-muted">
                {zoneName}, urutan {indicator.sortOrder}
              </p>
              {indicator.description && (
                <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
                  {indicator.description}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatePill tone={indicator.isActive ? "info" : "archived"}>
                {indicator.isActive ? "Aktif" : "Nonaktif"}
              </StatePill>
              {indicator.isCritical && (
                <StatePill tone="warning">Syarat kritis</StatePill>
              )}
              <button
                type="button"
                className="btn-secondary btn-small"
                onClick={startEdit}
                disabled={busy !== null}
              >
                Ubah
              </button>
              <button
                type="button"
                className="btn-secondary btn-small"
                onClick={handleToggle}
                disabled={busy !== null}
              >
                {busy === "toggle"
                  ? "Menyimpan..."
                  : indicator.isActive
                    ? "Nonaktifkan"
                    : "Aktifkan"}
              </button>
            </div>
          </div>
          {formError && (
            <p className="alert alert-error mt-3" role="alert">
              {formError}
            </p>
          )}
        </>
      )}
    </li>
  );
}

function ZoneRow({
  zone,
  index,
  onChanged,
}: {
  zone: ZoneAdmin;
  index: number;
  onChanged: (notice: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(zone.name);
  const [description, setDescription] = useState(zone.description ?? "");
  const [sortOrder, setSortOrder] = useState(String(zone.sortOrder));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"save" | "toggle" | null>(null);
  const [addingIndicator, setAddingIndicator] = useState(false);
  const prefix = `zone-${zone.id}`;

  function startEdit() {
    setName(zone.name);
    setDescription(zone.description ?? "");
    setSortOrder(String(zone.sortOrder));
    setErrors({});
    setFormError(null);
    setEditing(true);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const sort = parseSortOrder(sortOrder);
    if (sort.error) {
      setErrors({ sortOrder: sort.error });
      return;
    }

    setBusy("save");
    try {
      const updated = await updateZone(zone.id, {
        name: name.trim(),
        description: description.trim(),
        sortOrder: sort.sortOrder ?? 0,
      });
      setBusy(null);
      setEditing(false);
      onChanged(`Zona "${updated.name}" diperbarui.`);
    } catch (error: unknown) {
      const mapped = mapApiError(error, ["name", "description", "sortOrder"]);
      setErrors(mapped.errors);
      setFormError(mapped.message);
      setBusy(null);
    }
  }

  async function handleToggle() {
    setFormError(null);
    setBusy("toggle");
    try {
      const updated = await updateZone(zone.id, { isActive: !zone.isActive });
      setBusy(null);
      onChanged(
        updated.isActive
          ? `Zona "${updated.name}" diaktifkan; indikator aktifnya kembali masuk template baru.`
          : `Zona "${updated.name}" dinonaktifkan dan keluar dari template baru.`,
      );
    } catch (error: unknown) {
      setFormError(
        errorMessage(
          error,
          "Status zona gagal diubah. Periksa koneksi lalu coba lagi.",
        ),
      );
      setBusy(null);
    }
  }

  return (
    <li className="py-6">
      {editing ? (
        <form
          noValidate
          onSubmit={handleSave}
          aria-busy={busy === "save"}
          className="grid gap-4 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.5fr)_10rem] md:items-start"
        >
          <Field id={`${prefix}-name`} label="Nama zona" error={errors.name}>
            <input
              id={`${prefix}-name`}
              type="text"
              required
              value={name}
              disabled={busy !== null}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={fieldDescribedBy(`${prefix}-name`, errors.name)}
              onChange={(event) => {
                setName(event.target.value);
                setErrors((current) => ({ ...current, name: "" }));
              }}
              className="input-control"
            />
          </Field>
          <Field
            id={`${prefix}-description`}
            label="Deskripsi"
            error={errors.description}
          >
            <input
              id={`${prefix}-description`}
              type="text"
              value={description}
              disabled={busy !== null}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={fieldDescribedBy(
                `${prefix}-description`,
                errors.description,
              )}
              onChange={(event) => {
                setDescription(event.target.value);
                setErrors((current) => ({ ...current, description: "" }));
              }}
              className="input-control"
            />
          </Field>
          <Field
            id={`${prefix}-sort`}
            label="Urutan tampil"
            error={errors.sortOrder}
            hint={SORT_HINT}
          >
            <input
              id={`${prefix}-sort`}
              type="number"
              min={0}
              max={9999}
              step={1}
              inputMode="numeric"
              value={sortOrder}
              disabled={busy !== null}
              aria-invalid={Boolean(errors.sortOrder)}
              aria-describedby={fieldDescribedBy(
                `${prefix}-sort`,
                errors.sortOrder,
                SORT_HINT,
              )}
              onChange={(event) => {
                setSortOrder(event.target.value);
                setErrors((current) => ({ ...current, sortOrder: "" }));
              }}
              className="input-control"
            />
          </Field>

          {formError && (
            <p className="alert alert-error md:col-span-3" role="alert">
              {formError}
            </p>
          )}

          <div className="flex flex-wrap gap-3 md:col-span-3">
            <button
              type="submit"
              className="btn-primary"
              disabled={busy !== null}
            >
              {busy === "save" ? "Menyimpan..." : "Simpan perubahan"}
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setEditing(false)}
              disabled={busy !== null}
            >
              Batal
            </button>
          </div>
        </form>
      ) : (
        <>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  aria-hidden="true"
                  className="font-serif text-2xl leading-none text-accent tabular-nums"
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="font-serif text-xl">{zone.name}</h3>
                <StatePill tone={zone.isActive ? "info" : "archived"}>
                  {zone.isActive ? "Aktif" : "Nonaktif"}
                </StatePill>
              </div>
              <p className="mt-1 text-sm text-muted">
                Urutan tampil {zone.sortOrder}
              </p>
              {zone.description && (
                <p className="mt-2 max-w-prose text-sm leading-6 text-muted">
                  {zone.description}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className="btn-secondary btn-small"
                onClick={startEdit}
                disabled={busy !== null}
              >
                Ubah
              </button>
              <button
                type="button"
                className="btn-secondary btn-small"
                onClick={handleToggle}
                disabled={busy !== null}
              >
                {busy === "toggle"
                  ? "Menyimpan..."
                  : zone.isActive
                    ? "Nonaktifkan"
                    : "Aktifkan"}
              </button>
            </div>
          </div>
          {formError && (
            <p className="alert alert-error mt-3" role="alert">
              {formError}
            </p>
          )}
        </>
      )}

      <div className="mt-5 border-t border-line pt-4">
        {!zone.isActive && (
          <p className="mb-3 max-w-prose text-sm leading-6 text-muted">
            Zona ini nonaktif. Indikator di dalamnya tidak masuk template baru
            sampai zona diaktifkan kembali.
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-semibold">
            Indikator ({zone.indicators.length})
          </h4>
          <button
            type="button"
            className="btn-secondary btn-small"
            onClick={() => setAddingIndicator((value) => !value)}
            aria-expanded={addingIndicator}
            disabled={busy !== null}
          >
            {addingIndicator ? "Tutup form indikator" : "Tambah indikator"}
          </button>
        </div>

        {addingIndicator && (
          <IndicatorCreateForm
            zoneId={zone.id}
            onCancel={() => setAddingIndicator(false)}
            onCreated={(notice) => {
              setAddingIndicator(false);
              onChanged(notice);
            }}
          />
        )}

        {zone.indicators.length === 0 ? (
          <p className="mt-3 max-w-prose text-sm leading-6 text-muted">
            Belum ada indikator di zona ini. Tambahkan indikator pertama agar
            zona ini dapat masuk template audit baru.
          </p>
        ) : (
          <ul
            aria-label={`Indikator zona ${zone.name}`}
            className="mt-3 divide-y divide-line border-y border-line"
          >
            {zone.indicators.map((indicator) => (
              <IndicatorRow
                key={indicator.id}
                indicator={indicator}
                zoneName={zone.name}
                onChanged={onChanged}
              />
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}

export function ZoneEditor({
  zones,
  onChanged,
}: {
  zones: ZoneAdmin[];
  onChanged: (notice: string) => void;
}) {
  return (
    <div className="mt-6 space-y-6">
      <div>
        <h3 className="font-serif text-lg">Tambah zona</h3>
        <ZoneCreateForm onCreated={onChanged} />
      </div>

      {zones.length === 0 ? (
        <div className="surface-panel p-5">
          <p className="font-semibold">Belum ada zona audit.</p>
          <p className="mt-1 max-w-prose text-sm leading-6 text-muted">
            Tambahkan zona pertama pada formulir di atas, lalu isi indikator
            yang akan dinilai auditor di dalamnya.
          </p>
        </div>
      ) : (
        <ul
          aria-label="Daftar zona audit"
          className="divide-y divide-line border-y border-line"
        >
          {zones.map((zone, index) => (
            <ZoneRow
              key={zone.id}
              zone={zone}
              index={index}
              onChanged={onChanged}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
