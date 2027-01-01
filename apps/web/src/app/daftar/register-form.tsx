"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Field, fieldDescribedBy } from "@/components/form-field";
import { PasswordInput } from "@/components/password-input";
import { ApiError, apiRequest } from "@/lib/api";
import { sanitizeNextPath, withNextPath } from "@/lib/next-path";
import type { AuthResponse } from "@/lib/types";
import {
  focusFirstInvalidField,
  validateEmail,
  validateFullName,
  validatePassword,
  validatePasswordConfirmation,
} from "@/lib/validation";

export function RegisterForm() {
  const searchParams = useSearchParams();
  const next = sanitizeNextPath(searchParams.get("next"));

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const nextErrors: Record<string, string> = {};
    const fullNameError = validateFullName(fullName);
    if (fullNameError) {
      nextErrors["register-full-name"] = fullNameError;
    }
    const emailError = validateEmail(email);
    if (emailError) {
      nextErrors["register-email"] = emailError;
    }
    const passwordError = validatePassword(password);
    if (passwordError) {
      nextErrors["register-password"] = passwordError;
    }
    const confirmationError = validatePasswordConfirmation(
      password,
      confirmation,
    );
    if (confirmationError) {
      nextErrors["register-confirmation"] = confirmationError;
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      focusFirstInvalidField(nextErrors, [
        "register-full-name",
        "register-email",
        "register-password",
        "register-confirmation",
      ]);
      return;
    }

    setSubmitting(true);
    try {
      const result = await apiRequest<AuthResponse>("/auth/register", {
        method: "POST",
        body: {
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          password,
          next: next ?? undefined,
        },
      });
      const destination = sanitizeNextPath(result.redirectTo) ?? "/laporan-saya";
      window.location.assign(destination);
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        const fieldErrors: Record<string, string> = {};
        if (error.fieldErrors.email?.[0]) {
          fieldErrors["register-email"] = error.fieldErrors.email[0];
        }
        if (error.fieldErrors.password?.[0]) {
          fieldErrors["register-password"] = error.fieldErrors.password[0];
        }
        if (error.fieldErrors.fullName?.[0]) {
          fieldErrors["register-full-name"] = error.fieldErrors.fullName[0];
        }
        setErrors(fieldErrors);
        setFormError(
          Object.keys(error.fieldErrors).length === 0 ? error.message : null,
        );
        if (Object.keys(fieldErrors).length > 0) {
          focusFirstInvalidField(fieldErrors, [
            "register-full-name",
            "register-email",
            "register-password",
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

  return (
    <div>
      <h2 className="font-serif text-2xl sm:text-3xl">Buat akun pengguna</h2>
      <p className="mt-2 text-sm text-muted">
        Akun pengguna langsung aktif setelah pendaftaran.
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
          id="register-full-name"
          label="Nama lengkap"
          error={errors["register-full-name"]}
        >
          <input
            id="register-full-name"
            name="fullName"
            type="text"
            autoComplete="name"
            required
            value={fullName}
            disabled={submitting}
            aria-invalid={Boolean(errors["register-full-name"])}
            aria-describedby={fieldDescribedBy(
              "register-full-name",
              errors["register-full-name"],
            )}
            onChange={(event) => {
              setFullName(event.target.value);
              clearError("register-full-name");
            }}
            className="input-control"
          />
        </Field>

        <Field
          id="register-email"
          label="Email"
          error={errors["register-email"]}
          hint="Email ini dipakai untuk masuk."
        >
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            value={email}
            disabled={submitting}
            aria-invalid={Boolean(errors["register-email"])}
            aria-describedby={fieldDescribedBy(
              "register-email",
              errors["register-email"],
              "Email ini dipakai untuk masuk.",
            )}
            onChange={(event) => {
              setEmail(event.target.value);
              clearError("register-email");
            }}
            className="input-control"
            placeholder="nama@contoh.com"
          />
        </Field>

        <Field
          id="register-password"
          label="Kata sandi"
          error={errors["register-password"]}
          hint="Minimal 8 karakter."
        >
          <PasswordInput
            id="register-password"
            name="password"
            autoComplete="new-password"
            required
            value={password}
            disabled={submitting}
            aria-invalid={Boolean(errors["register-password"])}
            aria-describedby={fieldDescribedBy(
              "register-password",
              errors["register-password"],
              "Minimal 8 karakter.",
            )}
            onChange={(event) => {
              setPassword(event.target.value);
              clearError("register-password");
            }}
          />
        </Field>

        <Field
          id="register-confirmation"
          label="Ulangi kata sandi"
          error={errors["register-confirmation"]}
        >
          <PasswordInput
            id="register-confirmation"
            name="confirmPassword"
            autoComplete="new-password"
            required
            value={confirmation}
            disabled={submitting}
            aria-invalid={Boolean(errors["register-confirmation"])}
            aria-describedby={fieldDescribedBy(
              "register-confirmation",
              errors["register-confirmation"],
            )}
            onChange={(event) => {
              setConfirmation(event.target.value);
              clearError("register-confirmation");
            }}
          />
        </Field>

        <button type="submit" className="btn-primary w-full" disabled={submitting}>
          {submitting ? "Membuat akun..." : "Buat akun pengguna"}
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
          Ingin mendaftar sebagai auditor?{" "}
          <Link
            href={withNextPath("/daftar-auditor", next)}
            className="link-inline"
          >
            Ajukan akun auditor
          </Link>
        </p>
      </div>
    </div>
  );
}
