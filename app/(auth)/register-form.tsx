"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { register, type AuthState } from "@/app/actions/auth";
import { Icon } from "@/components/icons";
import { Msg, T, useUiPreferences } from "@/components/ui-preferences";

const initial: AuthState = {};

function Field({
  id,
  label,
  type = "text",
  autoComplete,
  error,
  placeholder,
  hint,
}: {
  id: string;
  label: string;
  type?: string;
  autoComplete?: string;
  error?: string;
  placeholder?: string;
  hint?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-base font-semibold">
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
        aria-describedby={[error ? `${id}-error` : "", hint ? `${id}-hint` : ""].filter(Boolean).join(" ") || undefined}
        className="mt-1.5 min-h-11 w-full rounded-control border border-outline bg-surface px-3 py-2 text-base aria-invalid:border-2 aria-invalid:border-danger"
      />
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-base text-text-muted">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1.5 flex items-start gap-1.5 text-base font-medium text-danger"><Icon name="warning" className="mt-0.5 size-5" /><Msg text={error} /></p>}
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
        <p role="status" className="flex items-start gap-2 rounded-control border border-status-memenuhi-border bg-status-memenuhi-bg p-3 text-base font-semibold text-status-memenuhi">
          <Icon name="checkCircle" className="mt-0.5 size-5" />
          <Msg text={state.success} />
        </p>
        <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 rounded-control px-1 font-semibold text-brand-ink underline underline-offset-4 hover:bg-brand-soft">
          <Icon name="arrowBack" className="size-5" />
          <T id="Kembali ke beranda" en="Back to home" />
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <fieldset>
        <legend className="text-base font-semibold"><T id="Daftar sebagai" en="Register as" /></legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <label className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-control border px-3 py-2 text-base font-semibold ${tipe === "public_user" ? "border-2 border-brand-ink bg-brand-soft" : "border-outline bg-surface hover:bg-surface-muted"}`}>
            <input
              type="radio"
              name="tipe"
              value="public_user"
              className="size-5 shrink-0 accent-brand-ink"
              checked={tipe === "public_user"}
              onChange={() => setTipe("public_user")}
            />
            <Icon name="person" className="size-5" />
            <T id="Pengguna Umum" en="Public User" />
          </label>
          <label className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-control border px-3 py-2 text-base font-semibold ${tipe === "auditor" ? "border-2 border-brand-ink bg-brand-soft" : "border-outline bg-surface hover:bg-surface-muted"}`}>
            <input
              type="radio"
              name="tipe"
              value="auditor"
              className="size-5 shrink-0 accent-brand-ink"
              checked={tipe === "auditor"}
              onChange={() => setTipe("auditor")}
            />
            <Icon name="verified" className="size-5" />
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
        <Field
          id="kredensial_url"
          label={language === "en" ? "Identity and assignment credentials link" : "Tautan identitas & kredensial penugasan"}
          type="url"
          placeholder="https://..."
          error={errors.kredensial_url}
          hint={language === "en" ? "Auditor accounts remain pending until approved by a Super Admin." : "Akun auditor berstatus pending hingga disetujui Super Admin."}
        />
      )}

      {errors.form && <p role="alert" className="flex items-start gap-2 rounded-control border border-status-gagal-border bg-status-gagal-bg p-3 text-base font-semibold text-status-gagal"><Icon name="warning" className="mt-0.5 size-5" /><Msg text={errors.form} /></p>}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-control bg-brand px-4 text-base font-semibold text-on-brand hover:bg-brand-hover disabled:opacity-60"
      >
        <Icon name={tipe === "auditor" ? "verified" : "person"} className="size-5" />
        {pending ? (language === "en" ? "Processing..." : "Memproses...") : tipe === "auditor" ? (language === "en" ? "Submit Auditor Application" : "Ajukan Pendaftaran Auditor") : <T id="Daftar" en="Register" />}
      </button>
      <p className="border-t border-border pt-4 text-base">
        <T id="Sudah punya akun?" en="Already have an account?" />{" "}
        <Link href={loginHref} className="inline-flex min-h-11 items-center rounded-control px-1 font-semibold text-brand-ink underline underline-offset-4 hover:bg-brand-soft">
          <T id="Masuk" en="Sign in" />
        </Link>
      </p>
    </form>
  );
}
