"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Field, fieldDescribedBy } from "@/components/form-field";
import { PasswordInput } from "@/components/password-input";
import { ApiError, apiRequest } from "@/lib/api";
import { sanitizeNextPath, withNextPath } from "@/lib/next-path";
import type { AuthResponse, InstitutionOption } from "@/lib/types";
import {
  focusFirstInvalidField,
  validateEmail,
  validateFullName,
  validatePassword,
  validatePasswordConfirmation,
} from "@/lib/validation";

const MAX_CREDENTIAL_BYTES = 5 * 1024 * 1024;
const ALLOWED_CREDENTIAL_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];

interface InstitutionsState {
  status: "loading" | "error" | "ready";
  items: InstitutionOption[];
  message?: string;
}

function validateCredential(file: File | null): string | null {
  if (!file) {
    return "Dokumen kredensial wajib diunggah.";
  }
  if (file.size === 0) {
    return "Dokumen kredensial kosong.";
  }
  if (file.size > MAX_CREDENTIAL_BYTES) {
    return "Ukuran dokumen kredensial maksimal 5 MB.";
  }
  if (file.type && !ALLOWED_CREDENTIAL_TYPES.includes(file.type)) {
    return "Format dokumen harus PDF, JPEG, PNG, atau WebP.";
  }
  return null;
}

export function AuditorRegisterForm() {
  const searchParams = useSearchParams();
  const next = sanitizeNextPath(searchParams.get("next"));

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [homeInstitutionId, setHomeInstitutionId] = useState("");
  const [credential, setCredential] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [institutions, setInstitutions] = useState<InstitutionsState>({
    status: "loading",
    items: [],
  });
  const [institutionAttempt, setInstitutionAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    apiRequest<{ institutions: InstitutionOption[] }>(
      "/institutions/active-options",
    )
      .then((data) => {
        if (!cancelled) {
          setInstitutions({ status: "ready", items: data.institutions });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setInstitutions({
            status: "error",
            items: [],
            message:
              error instanceof ApiError
                ? error.message
                : "Daftar instansi gagal dimuat.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [institutionAttempt]);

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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const nextErrors: Record<string, string> = {};
    const fullNameError = validateFullName(fullName);
    if (fullNameError) {
      nextErrors["auditor-full-name"] = fullNameError;
    }
    const emailError = validateEmail(email);
    if (emailError) {
      nextErrors["auditor-email"] = emailError;
    }
    const passwordError = validatePassword(password);
    if (passwordError) {
      nextErrors["auditor-password"] = passwordError;
    }
    const confirmationError = validatePasswordConfirmation(
      password,
      confirmation,
    );
    if (confirmationError) {
      nextErrors["auditor-confirmation"] = confirmationError;
    }
    const credentialError = validateCredential(credential);
    if (credentialError) {
      nextErrors["auditor-credential"] = credentialError;
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      focusFirstInvalidField(nextErrors, [
        "auditor-full-name",
        "auditor-email",
        "auditor-password",
        "auditor-confirmation",
        "auditor-credential",
      ]);
      return;
    }

    if (!credential) {
      return;
    }

    const formData = new FormData();
    formData.append("fullName", fullName.trim());
    formData.append("email", email.trim().toLowerCase());
    formData.append("password", password);
    if (next) {
      formData.append("next", next);
    }
    if (homeInstitutionId) {
      formData.append("homeInstitutionId", homeInstitutionId);
    }
    formData.append("credential", credential);

    setSubmitting(true);
    try {
      const result = await apiRequest<AuthResponse>(
        "/auth/register/auditor",
        {
          method: "POST",
          body: formData,
        },
      );
      const destination = sanitizeNextPath(result.redirectTo) ?? "/auditor/status";
      window.location.assign(destination);
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        const fieldErrors: Record<string, string> = {};
        if (error.fieldErrors.fullName?.[0]) {
          fieldErrors["auditor-full-name"] = error.fieldErrors.fullName[0];
        }
        if (error.fieldErrors.email?.[0]) {
          fieldErrors["auditor-email"] = error.fieldErrors.email[0];
        }
        if (error.fieldErrors.password?.[0]) {
          fieldErrors["auditor-password"] = error.fieldErrors.password[0];
        }
        if (error.fieldErrors.homeInstitutionId?.[0]) {
          fieldErrors["auditor-institution"] =
            error.fieldErrors.homeInstitutionId[0];
        }
        if (error.fieldErrors.credential?.[0]) {
          fieldErrors["auditor-credential"] =
            error.fieldErrors.credential[0];
        }
        setErrors(fieldErrors);
        setFormError(
          Object.keys(error.fieldErrors).length === 0 ? error.message : null,
        );
        if (Object.keys(fieldErrors).length > 0) {
          focusFirstInvalidField(fieldErrors, [
            "auditor-full-name",
            "auditor-email",
            "auditor-password",
            "auditor-institution",
            "auditor-credential",
          ]);
        }
      } else {
        setFormError(
          "Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.",
        );
      }
      setSubmitting(false);
    }
  }

  const institutionHint =
    institutions.status === "ready" && institutions.items.length === 0
      ? "Belum ada institusi aktif. Pilih auditor independen untuk saat ini."
      : "Pilih instansi atau institusi asal, atau kosongkan jika Anda auditor independen.";

  return (
    <div>
      <h2 className="font-serif text-2xl sm:text-3xl">Ajukan akun auditor</h2>
      <p className="mt-2 text-sm text-muted">
        Pengajuan disimpan dengan status pending sampai admin memverifikasi
        dokumen kredensial Anda.
      </p>
      {formError && (
        <p className="alert alert-error mt-5" role="alert">
          {formError}
        </p>
      )}

      <form
        noValidate
        onSubmit={handleSubmit}
        aria-busy={submitting}
        className="mt-6 space-y-5"
      >
        <Field
          id="auditor-full-name"
          label="Nama lengkap"
          error={errors["auditor-full-name"]}
        >
          <input
            id="auditor-full-name"
            name="fullName"
            type="text"
            autoComplete="name"
            required
            value={fullName}
            disabled={submitting}
            aria-invalid={Boolean(errors["auditor-full-name"])}
            aria-describedby={fieldDescribedBy(
              "auditor-full-name",
              errors["auditor-full-name"],
            )}
            onChange={(event) => {
              setFullName(event.target.value);
              clearError("auditor-full-name");
            }}
            className="input-control"
          />
        </Field>

        <Field
          id="auditor-email"
          label="Email"
          error={errors["auditor-email"]}
          hint="Email ini dipakai untuk masuk ke akun Anda."
        >
          <input
            id="auditor-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            value={email}
            disabled={submitting}
            aria-invalid={Boolean(errors["auditor-email"])}
            aria-describedby={fieldDescribedBy(
              "auditor-email",
              errors["auditor-email"],
              "Email ini dipakai untuk masuk ke akun Anda.",
            )}
            onChange={(event) => {
              setEmail(event.target.value);
              clearError("auditor-email");
            }}
            className="input-control"
            placeholder="nama@contoh.com"
          />
        </Field>

        <Field
          id="auditor-password"
          label="Kata sandi"
          error={errors["auditor-password"]}
          hint="Minimal 8 karakter."
        >
          <PasswordInput
            id="auditor-password"
            name="password"
            autoComplete="new-password"
            required
            value={password}
            disabled={submitting}
            aria-invalid={Boolean(errors["auditor-password"])}
            aria-describedby={fieldDescribedBy(
              "auditor-password",
              errors["auditor-password"],
              "Minimal 8 karakter.",
            )}
            onChange={(event) => {
              setPassword(event.target.value);
              clearError("auditor-password");
            }}
          />
        </Field>

        <Field
          id="auditor-confirmation"
          label="Ulangi kata sandi"
          error={errors["auditor-confirmation"]}
        >
          <PasswordInput
            id="auditor-confirmation"
            name="confirmPassword"
            autoComplete="new-password"
            required
            value={confirmation}
            disabled={submitting}
            aria-invalid={Boolean(errors["auditor-confirmation"])}
            aria-describedby={fieldDescribedBy(
              "auditor-confirmation",
              errors["auditor-confirmation"],
            )}
            onChange={(event) => {
              setConfirmation(event.target.value);
              clearError("auditor-confirmation");
            }}
          />
        </Field>

        <Field
          id="auditor-institution"
          label="Instansi asal (opsional)"
          error={errors["auditor-institution"]}
          hint={institutionHint}
        >
          <select
            id="auditor-institution"
            name="homeInstitutionId"
            value={homeInstitutionId}
            disabled={
              submitting ||
              institutions.status === "loading" ||
              institutions.status === "error"
            }
            aria-invalid={Boolean(errors["auditor-institution"])}
            aria-describedby={fieldDescribedBy(
              "auditor-institution",
              errors["auditor-institution"],
              institutionHint,
            )}
            onChange={(event) => {
              setHomeInstitutionId(event.target.value);
              clearError("auditor-institution");
            }}
            className="input-control"
          >
            <option value="">
              {institutions.status === "loading"
                ? "Memuat daftar instansi..."
                : institutions.status === "error"
                  ? "Daftar instansi tidak tersedia"
                  : "Auditor independen (tanpa instansi asal)"}
            </option>
            {institutions.items.map((institution) => (
              <option key={institution.id} value={institution.id}>
                {institution.name}, {institution.city}
              </option>
            ))}
          </select>
        </Field>

        {institutions.status === "error" && (
          <div className="alert alert-error space-y-3" role="alert">
            <p>
              {institutions.message ??
                "Daftar instansi gagal dimuat."}{" "}
              Anda tetap dapat mendaftar sebagai auditor independen.
            </p>
            <button
              type="button"
              className="btn-secondary btn-small"
              onClick={() => {
                setInstitutions({ status: "loading", items: [] });
                setInstitutionAttempt((value) => value + 1);
              }}
            >
              Muat ulang daftar instansi
            </button>
          </div>
        )}

        <Field
          id="auditor-credential"
          label="Dokumen kredensial"
          error={errors["auditor-credential"]}
          hint={`Contoh: scan KTP atau surat keterangan auditor. PDF, JPEG, PNG, atau WebP. Maksimal 5 MB.${
            credential ? ` Berkas dipilih: ${credential.name}.` : ""
          }`}
        >
          <input
            id="auditor-credential"
            name="credential"
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
            required
            disabled={submitting}
            aria-invalid={Boolean(errors["auditor-credential"])}
            aria-describedby={fieldDescribedBy(
              "auditor-credential",
              errors["auditor-credential"],
              `Contoh: scan KTP atau surat keterangan auditor. PDF, JPEG, PNG, atau WebP. Maksimal 5 MB.${
                credential ? ` Berkas dipilih: ${credential.name}.` : ""
              }`,
            )}
            onChange={(event) => {
              setCredential(event.target.files?.[0] ?? null);
              clearError("auditor-credential");
            }}
            className="input-control input-file"
          />
        </Field>

        <button type="submit" className="btn-primary w-full" disabled={submitting}>
          {submitting ? "Mengirim pengajuan..." : "Kirim pengajuan auditor"}
        </button>
      </form>

      <div className="mt-6 space-y-2 border-t border-line pt-5 text-sm text-muted">
        <p>
          Sudah punya akun?{" "}
          <Link href={withNextPath("/masuk", next)} className="link-inline">
            Masuk
          </Link>
        </p>
        <p>
          Ingin akun pengguna biasa?{" "}
          <Link href={withNextPath("/daftar", next)} className="link-inline">
            Daftar sebagai pengguna
          </Link>
        </p>
      </div>
    </div>
  );
}
