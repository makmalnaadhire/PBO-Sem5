"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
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
const MAX_CREDENTIAL_FILES = 3;
const ALLOWED_CREDENTIAL_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];

const CREDENTIAL_HINT =
  "Contoh: scan KTP atau surat keterangan auditor. Maksimal 3 berkas PDF, JPEG, PNG, atau WebP, masing-masing 5 MB.";

interface InstitutionsState {
  status: "loading" | "error" | "ready";
  items: InstitutionOption[];
  message?: string;
}

function validateCredential(file: File): string | null {
  if (file.size === 0) {
    return `Berkas ${file.name} kosong.`;
  }
  if (file.size > MAX_CREDENTIAL_BYTES) {
    return `Ukuran ${file.name} melebihi 5 MB.`;
  }
  if (file.type && !ALLOWED_CREDENTIAL_TYPES.includes(file.type)) {
    return `Format ${file.name} harus PDF, JPEG, PNG, atau WebP.`;
  }
  return null;
}

interface SelectedCredential {
  file: File;
  previewUrl: string;
}

function fileKey(file: File): string {
  return `${file.name}:${file.size}:${file.lastModified}`;
}

const UPLOAD_ICON_PATHS = {
  upload: "M10 13V3.5M6 7l4-3.5L14 7M3 13v3.5h14V13",
  document: "M5 2.5h6.5L15 6v11.5H5zM11.5 2.5V6H15M7.5 10h5M7.5 13h5",
};

function UploadIcon({ name }: { name: keyof typeof UPLOAD_ICON_PATHS }) {
  return (
    <svg
      className="h-5 w-5 shrink-0"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={UPLOAD_ICON_PATHS[name]} />
    </svg>
  );
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

export function AuditorRegisterForm() {
  const searchParams = useSearchParams();
  const next = sanitizeNextPath(searchParams.get("next"));

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [homeInstitutionId, setHomeInstitutionId] = useState("");
  const [credentials, setCredentials] = useState<SelectedCredential[]>([]);
  const credentialInputRef = useRef<HTMLInputElement>(null);
  const previewUrlsRef = useRef(new Set<string>());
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

  useEffect(() => {
    const previewUrls = previewUrlsRef.current;
    return () => {
      previewUrls.forEach((url) => URL.revokeObjectURL(url));
      previewUrls.clear();
    };
  }, []);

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

  const credentialsFull = credentials.length >= MAX_CREDENTIAL_FILES;

  function addCredentials(incoming: File[]) {
    if (incoming.length === 0) {
      return;
    }
    const nextFiles = [...credentials];
    const problems: string[] = [];
    for (const file of incoming) {
      if (nextFiles.some((item) => fileKey(item.file) === fileKey(file))) {
        continue;
      }
      const problem =
        validateCredential(file) ??
        (nextFiles.length >= MAX_CREDENTIAL_FILES
          ? `Maksimal ${MAX_CREDENTIAL_FILES} dokumen. Berkas ${file.name} tidak ditambahkan.`
          : null);
      if (problem) {
        problems.push(problem);
      } else {
        const previewUrl = URL.createObjectURL(file);
        previewUrlsRef.current.add(previewUrl);
        nextFiles.push({ file, previewUrl });
      }
    }
    setCredentials(nextFiles);
    if (problems.length > 0) {
      setErrors((current) => ({
        ...current,
        "auditor-credential": problems.join(" "),
      }));
    } else {
      clearError("auditor-credential");
    }
  }

  function removeCredential(target: SelectedCredential) {
    URL.revokeObjectURL(target.previewUrl);
    previewUrlsRef.current.delete(target.previewUrl);
    setCredentials((current) => current.filter((item) => item !== target));
    clearError("auditor-credential");
    // Ditunda karena input masih nonaktif saat jumlah berkas penuh.
    window.setTimeout(() => credentialInputRef.current?.focus(), 0);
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
    if (credentials.length === 0) {
      nextErrors["auditor-credential"] = "Dokumen kredensial wajib diunggah.";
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
    for (const { file } of credentials) {
      formData.append("credential", file);
    }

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
          hint={CREDENTIAL_HINT}
        >
          {credentials.length > 0 && (
            <ul aria-label="Dokumen terpilih" className="mb-2 space-y-2">
              {credentials.map((item) => {
                const { file, previewUrl } = item;
                return (
                  <li
                    key={fileKey(file)}
                    className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-line p-2"
                  >
                    <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-md bg-track">
                      {file.type.startsWith("image/") ? (
                        <img
                          src={previewUrl}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <UploadIcon name="document" />
                      )}
                    </span>
                    <p className="min-w-0 flex-1 basis-40 text-sm">
                      <span className="block font-semibold break-words">
                        {file.name}
                      </span>
                      <span className="text-muted">
                        {formatFileSize(file.size)}
                      </span>
                    </p>
                    <div className="ml-auto flex shrink-0 gap-2">
                      <a
                        href={previewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-secondary btn-small"
                        aria-label={`Lihat dokumen ${file.name} di tab baru`}
                      >
                        Lihat
                      </a>
                      <button
                        type="button"
                        className="btn-secondary btn-small"
                        onClick={() => removeCredential(item)}
                        disabled={submitting}
                        aria-label={`Hapus dokumen ${file.name}`}
                      >
                        Hapus
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <div
            className="relative"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              if (!submitting) {
                addCredentials(Array.from(event.dataTransfer.files));
              }
            }}
          >
            <input
              ref={credentialInputRef}
              id="auditor-credential"
              name="credential"
              type="file"
              multiple
              accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
              aria-required="true"
              disabled={submitting || credentialsFull}
              aria-invalid={Boolean(errors["auditor-credential"])}
              aria-describedby={fieldDescribedBy(
                "auditor-credential",
                errors["auditor-credential"],
                CREDENTIAL_HINT,
              )}
              onChange={(event) => {
                addCredentials(Array.from(event.target.files ?? []));
                // Dikosongkan agar berkas yang baru dihapus bisa dipilih lagi.
                event.target.value = "";
              }}
              className="peer sr-only"
            />
            {!credentialsFull && (
              <label htmlFor="auditor-credential" className="upload-box">
                <UploadIcon name="upload" />
                <span>
                  {credentials.length === 0
                    ? "Pilih dokumen"
                    : "Tambah dokumen"}
                  <span className="hidden font-normal text-muted sm:inline">
                    {" "}
                    atau seret ke sini
                  </span>
                </span>
              </label>
            )}
          </div>
          <p className="sr-only" role="status">
            {credentials.length > 0
              ? `${credentials.length} dari ${MAX_CREDENTIAL_FILES} dokumen dipilih.`
              : ""}
          </p>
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
