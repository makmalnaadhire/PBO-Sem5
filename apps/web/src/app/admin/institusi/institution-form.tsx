"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Field, fieldDescribedBy } from "@/components/form-field";
import { ApiError } from "@/lib/api";
import {
  createInstitution,
  updateInstitution,
} from "@/lib/institutions";
import { slugifyInstitutionName } from "@/lib/slug";
import type { InstitutionAdmin } from "@/lib/types";
import {
  focusFirstInvalidField,
  validateInstitutionAddress,
  validateInstitutionCity,
  validateInstitutionDescription,
  validateInstitutionName,
  validateInstitutionSlug,
} from "@/lib/validation";

type InstitutionFormProps =
  | { mode: "create" }
  | { mode: "edit"; institution: InstitutionAdmin };

const LOCKED_CITY = "Balikpapan";
const LOCKED_CITY_HINT = "Wilayah layanan dikunci ke Kota Balikpapan.";
const DESCRIPTION_HINT =
  "Wajib diisi, minimal 5 karakter, maksimal 600 karakter.";
const NAME_HINT =
  "Contoh: Dinas Pendidikan Kota Balikpapan. 2 sampai 200 karakter.";
const ADDRESS_HINT =
  "Contoh: Jalan Jenderal Sudirman, dekat kantor pos. 3 sampai 500 karakter.";

const FIELD_IDS: Record<string, string> = {
  name: "institution-name",
  slug: "institution-slug",
  address: "institution-address",
  city: "institution-city",
  description: "institution-description",
};

export function InstitutionForm(props: InstitutionFormProps) {
  const institution = props.mode === "edit" ? props.institution : null;
  const router = useRouter();

  const [name, setName] = useState(institution?.name ?? "");
  const [slug, setSlug] = useState(institution?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(institution));
  const [address, setAddress] = useState(institution?.address ?? "");
  const [description, setDescription] = useState(
    institution?.description ?? "",
  );
  const [isActive, setIsActive] = useState(institution?.isActive ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function clearError(field: string) {
    setErrors((current) => {
      if (!current[field]) {
        return current;
      }
      const updated = { ...current };
      delete updated[field];
      return updated;
    });
  }

  function handleNameChange(value: string) {
    setName(value);
    clearError("institution-name");
    if (!slugEdited) {
      setSlug(slugifyInstitutionName(value));
      clearError("institution-slug");
    }
  }

  function regenerateSlug() {
    setSlug(slugifyInstitutionName(name));
    setSlugEdited(false);
    clearError("institution-slug");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const trimmedName = name.trim();
    const effectiveSlug =
      slug.trim().toLowerCase() || slugifyInstitutionName(trimmedName);
    const nextErrors: Record<string, string> = {};

    const nameError = validateInstitutionName(name);
    if (nameError) {
      nextErrors["institution-name"] = nameError;
    }
    if (!effectiveSlug) {
      nextErrors["institution-slug"] =
        "Slug wajib diisi atau dibentuk dari nama institusi.";
    } else {
      const slugError = validateInstitutionSlug(effectiveSlug);
      if (slugError) {
        nextErrors["institution-slug"] = slugError;
      }
    }
    const addressError = validateInstitutionAddress(address);
    if (addressError) {
      nextErrors["institution-address"] = addressError;
    }
    const cityError = validateInstitutionCity(LOCKED_CITY);
    if (cityError) {
      nextErrors["institution-city"] = cityError;
    }
    const descriptionError = validateInstitutionDescription(description);
    if (descriptionError) {
      nextErrors["institution-description"] = descriptionError;
    }

    setErrors(nextErrors);
    const fieldOrder = [
      "institution-name",
      "institution-slug",
      "institution-address",
      "institution-city",
      "institution-description",
    ];
    if (Object.keys(nextErrors).length > 0) {
      focusFirstInvalidField(nextErrors, fieldOrder);
      return;
    }

    setSubmitting(true);
    const payload = {
      name: trimmedName,
      slug: effectiveSlug,
      address: address.trim(),
      city: LOCKED_CITY,
      description: description.trim(),
      isActive,
    };

    try {
      if (institution) {
        await updateInstitution(institution.id, payload);
        router.push("/admin/institusi?hasil=diperbarui");
      } else {
        await createInstitution(payload);
        router.push("/admin/institusi?hasil=ditambah");
      }
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        const clientErrors: Record<string, string> = {};
        for (const [serverField, fieldId] of Object.entries(FIELD_IDS)) {
          const message = error.fieldErrors[serverField]?.[0];
          if (message) {
            clientErrors[fieldId] = message;
          }
        }
        setErrors(clientErrors);
        setFormError(
          error.fieldErrors.form?.[0] ??
            (Object.keys(clientErrors).length === 0 ? error.message : null),
        );
        if (Object.keys(clientErrors).length > 0) {
          focusFirstInvalidField(clientErrors, fieldOrder);
        }
      } else {
        setFormError(
          "Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.",
        );
      }
      setSubmitting(false);
    }
  }

  return (
    <div>
      {formError && (
        <p className="alert alert-error mb-5" role="alert">
          {formError}
        </p>
      )}

      <form
        noValidate
        onSubmit={handleSubmit}
        aria-busy={submitting}
        className="space-y-5"
      >
        <Field
          id="institution-name"
          label="Nama institusi"
          error={errors["institution-name"]}
          hint={NAME_HINT}
        >
          <input
            id="institution-name"
            name="name"
            type="text"
            required
            value={name}
            disabled={submitting}
            aria-invalid={Boolean(errors["institution-name"])}
            aria-describedby={fieldDescribedBy(
              "institution-name",
              errors["institution-name"],
              NAME_HINT,
            )}
            onChange={(event) => handleNameChange(event.target.value)}
            className="input-control"
            placeholder="Nama resmi institusi atau fasilitas publik"
          />
        </Field>

        <Field
          id="institution-slug"
          label="Slug"
          error={errors["institution-slug"]}
          hint="Dibentuk otomatis dari nama. Gunakan huruf kecil, angka, dan tanda hubung."
        >
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="institution-slug"
              name="slug"
              type="text"
              value={slug}
              disabled={submitting}
              aria-invalid={Boolean(errors["institution-slug"])}
              aria-describedby={fieldDescribedBy(
                "institution-slug",
                errors["institution-slug"],
                "Dibentuk otomatis dari nama. Gunakan huruf kecil, angka, dan tanda hubung.",
              )}
              onChange={(event) => {
                setSlug(event.target.value);
                setSlugEdited(true);
                clearError("institution-slug");
              }}
              className="input-control min-w-0 flex-1"
              placeholder="nama-institusi"
            />
            <button
              type="button"
              className="btn-secondary btn-small sm:shrink-0"
              onClick={regenerateSlug}
              disabled={!name.trim() || submitting}
            >
              Buat dari nama
            </button>
          </div>
        </Field>

        <Field
          id="institution-address"
          label="Alamat atau lokasi"
          error={errors["institution-address"]}
          hint={ADDRESS_HINT}
        >
          <textarea
            id="institution-address"
            name="address"
            rows={2}
            required
            value={address}
            disabled={submitting}
            aria-invalid={Boolean(errors["institution-address"])}
            aria-describedby={fieldDescribedBy(
              "institution-address",
              errors["institution-address"],
              ADDRESS_HINT,
            )}
            onChange={(event) => {
              setAddress(event.target.value);
              clearError("institution-address");
            }}
            className="input-control resize-y"
            placeholder="Jalan, nomor, dan patokan lokasi"
          />
        </Field>

        <Field
          id="institution-city"
          label="Kota"
          error={errors["institution-city"]}
          hint={LOCKED_CITY_HINT}
        >
          <input
            id="institution-city"
            name="city"
            type="text"
            required
            value={LOCKED_CITY}
            readOnly
            disabled={submitting}
            aria-readonly="true"
            aria-invalid={Boolean(errors["institution-city"])}
            aria-describedby={fieldDescribedBy(
              "institution-city",
              errors["institution-city"],
              LOCKED_CITY_HINT,
            )}
            className="input-control"
          />
        </Field>

        <Field
          id="institution-description"
          label="Deskripsi singkat"
          error={errors["institution-description"]}
          hint={DESCRIPTION_HINT}
        >
          <textarea
            id="institution-description"
            name="description"
            rows={3}
            required
            value={description}
            disabled={submitting}
            aria-invalid={Boolean(errors["institution-description"])}
            aria-describedby={fieldDescribedBy(
              "institution-description",
              errors["institution-description"],
              DESCRIPTION_HINT,
            )}
            onChange={(event) => {
              setDescription(event.target.value);
              clearError("institution-description");
            }}
            className="input-control resize-y"
            placeholder="Ringkasan singkat tentang institusi atau fasilitas publik"
          />
        </Field>

        <label
          htmlFor="institution-active"
          className="flex min-h-11 cursor-pointer items-start gap-3 py-2"
        >
          <input
            id="institution-active"
            name="isActive"
            type="checkbox"
            checked={isActive}
            disabled={submitting}
            onChange={(event) => setIsActive(event.target.checked)}
            className="mt-1 h-5 w-5 shrink-0 accent-[var(--primary)]"
          />
          <span className="min-w-0 break-words">
            <span className="block font-semibold">Institusi aktif</span>
            <span className="mt-0.5 block max-w-prose text-sm leading-6 text-muted">
              Institusi aktif tersedia untuk pilihan publik. Nonaktifkan untuk
              menyembunyikannya dari pilihan publik tanpa menghapus data
              historis.
            </span>
          </span>
        </label>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            className="btn-primary"
            disabled={submitting}
          >
            {submitting ? "Menyimpan..." : "Simpan institusi"}
          </button>
          <Link href="/admin/institusi" className="btn-secondary">
            Batal
          </Link>
        </div>
      </form>
    </div>
  );
}
