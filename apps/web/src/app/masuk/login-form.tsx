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
} from "@/lib/validation";

export function LoginForm() {
  const searchParams = useSearchParams();
  const next = sanitizeNextPath(searchParams.get("next"));
  const loggedOut = searchParams.get("keluar") === "1";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const nextErrors: Record<string, string> = {};
    const emailError = validateEmail(email);
    if (emailError) {
      nextErrors["login-email"] = emailError;
    }
    if (!password) {
      nextErrors["login-password"] = "Kata sandi wajib diisi.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      focusFirstInvalidField(nextErrors, ["login-email", "login-password"]);
      return;
    }

    setSubmitting(true);
    try {
      const result = await apiRequest<AuthResponse>("/auth/login", {
        method: "POST",
        body: {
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
          fieldErrors["login-email"] = error.fieldErrors.email[0];
        }
        if (error.fieldErrors.password?.[0]) {
          fieldErrors["login-password"] = error.fieldErrors.password[0];
        }
        setErrors(fieldErrors);
        setFormError(
          Object.keys(error.fieldErrors).length === 0 ? error.message : null,
        );
        if (Object.keys(fieldErrors).length > 0) {
          focusFirstInvalidField(fieldErrors, [
            "login-email",
            "login-password",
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
      <h2 className="font-serif text-2xl sm:text-3xl">Masuk dengan email</h2>
      <p className="mt-2 text-sm text-muted">
        Gunakan akun yang sudah terdaftar. Peran Anda akan diarahkan ke ruang
        yang sesuai.
      </p>

      {loggedOut && (
        <p className="alert alert-success mt-5" role="status">
          Sesi Anda sudah diakhiri. Silakan masuk kembali.
        </p>
      )}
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
          id="login-email"
          label="Email"
          error={errors["login-email"]}
          hint="Gunakan email yang sama saat mendaftar."
        >
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            value={email}
            disabled={submitting}
            aria-invalid={Boolean(errors["login-email"])}
            aria-describedby={fieldDescribedBy(
              "login-email",
              errors["login-email"],
              "Gunakan email yang sama saat mendaftar.",
            )}
            onChange={(event) => {
              setEmail(event.target.value);
              if (errors["login-email"]) {
                setErrors((current) => {
                  const updated = { ...current };
                  delete updated["login-email"];
                  return updated;
                });
              }
            }}
            className="input-control"
            placeholder="nama@contoh.com"
          />
        </Field>

        <Field id="login-password" label="Kata sandi" error={errors["login-password"]}>
          <PasswordInput
            id="login-password"
            name="password"
            autoComplete="current-password"
            required
            value={password}
            disabled={submitting}
            aria-invalid={Boolean(errors["login-password"])}
            aria-describedby={fieldDescribedBy(
              "login-password",
              errors["login-password"],
            )}
            onChange={(event) => {
              setPassword(event.target.value);
              if (errors["login-password"]) {
                setErrors((current) => {
                  const updated = { ...current };
                  delete updated["login-password"];
                  return updated;
                });
              }
            }}
          />
        </Field>

        <button type="submit" className="btn-primary w-full" disabled={submitting}>
          {submitting ? "Memeriksa akun..." : "Masuk"}
        </button>
      </form>

      <div className="mt-6 space-y-2 border-t border-line pt-5 text-sm text-muted">
        <p>
          Belum punya akun?{" "}
          <Link href={withNextPath("/daftar", next)} className="link-inline">
            Daftar sebagai pengguna
          </Link>
        </p>
        <p>
          Ingin menjadi auditor?{" "}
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
