"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { register, type AuthState } from "@/app/actions/auth";
import { Msg, T, useUiPreferences } from "@/components/ui-preferences";

const initial: AuthState = {};

function Field({
  id,
  label,
  type = "text",
  autoComplete,
  error,
  placeholder,
}: {
  id: string;
  label: string;
  type?: string;
  autoComplete?: string;
  error?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        autoComplete={autoComplete}
        placeholder={placeholder}
        required
        aria-invalid={!!error}
        className="mt-1 w-full rounded-control border border-border-strong px-3 py-2"
      />
      {error && <p className="mt-1 text-sm text-danger"><Msg text={error} /></p>}
    </div>
  );
}

export function RegisterForm({ callbackUrl }: { callbackUrl: string }) {
  const [state, action, pending] = useActionState(register, initial);
  const { language } = useUiPreferences();
  const [tipe, setTipe] = useState<"public_user" | "auditor">("public_user");
  const errors = state.fieldErrors ?? {};
  const loginHref = callbackUrl ? `/login?callbackUrl=${encodeURIComponent(callbackUrl)}` : "/login";

  if (state.success) {
    return (
      <div className="space-y-4">
        <p role="status" className="rounded-control border border-status-memenuhi-border bg-status-memenuhi-bg p-3 text-sm text-status-memenuhi">
          <Msg text={state.success} />
        </p>
        <Link href="/" className="font-semibold text-brand-ink underline">
          <T id="Kembali ke beranda" en="Back to home" />
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <fieldset>
        <legend className="text-sm font-semibold"><T id="Daftar sebagai" en="Register as" /></legend>
        <div className="mt-1 flex gap-4">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="tipe"
              value="public_user"
              checked={tipe === "public_user"}
              onChange={() => setTipe("public_user")}
            />
            <T id="Pengguna Umum" en="Public User" />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="tipe"
              value="auditor"
              checked={tipe === "auditor"}
              onChange={() => setTipe("auditor")}
            />
            <T id="Auditor" en="Auditor" />
          </label>
        </div>
      </fieldset>

      <Field id="nama" label={language === "en" ? "Full name" : "Nama lengkap"} autoComplete="name" error={errors.nama} />
      <Field id="email" label="Email" type="email" autoComplete="email" error={errors.email} />
      <Field
        id="password"
        label={language === "en" ? "Password (min. 8 characters)" : "Kata sandi (min. 8 karakter)"}
        type="password"
        autoComplete="new-password"
        error={errors.password}
      />
      <Field
        id="konfirmasi"
        label={language === "en" ? "Confirm password" : "Konfirmasi kata sandi"}
        type="password"
        autoComplete="new-password"
        error={errors.konfirmasi}
      />

      {tipe === "auditor" && (
        <div>
          <Field
            id="kredensial_url"
            label={language === "en" ? "Identity and assignment credentials link" : "Tautan identitas & kredensial penugasan"}
            type="url"
            placeholder="https://..."
            error={errors.kredensial_url}
          />
          <p className="mt-1 text-xs text-text-muted">
            {language === "en" ? "Auditor accounts remain pending until approved by a Super Admin." : "Akun auditor berstatus pending hingga disetujui Super Admin."}
          </p>
        </div>
      )}

      {errors.form && <p className="text-sm text-danger"><Msg text={errors.form} /></p>}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-control bg-brand px-4 py-2 font-semibold text-on-brand hover:bg-brand-hover disabled:opacity-60"
      >
        {pending ? (language === "en" ? "Processing..." : "Memproses...") : tipe === "auditor" ? (language === "en" ? "Submit Auditor Application" : "Ajukan Pendaftaran Auditor") : <T id="Daftar" en="Register" />}
      </button>
      <p className="text-sm">
        <T id="Sudah punya akun?" en="Already have an account?" />{" "}
        <Link href={loginHref} className="font-semibold text-brand-ink underline">
          <T id="Masuk" en="Sign in" />
        </Link>
      </p>
    </form>
  );
}
