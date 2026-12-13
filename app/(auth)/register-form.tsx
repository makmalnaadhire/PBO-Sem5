"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { register, type AuthState } from "@/app/actions/auth";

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
        className="mt-1 w-full rounded border border-gray-500 px-3 py-2"
      />
      {error && <p className="mt-1 text-sm text-red-700">{error}</p>}
    </div>
  );
}

export function RegisterForm({ callbackUrl }: { callbackUrl: string }) {
  const [state, action, pending] = useActionState(register, initial);
  const [tipe, setTipe] = useState<"public_user" | "auditor">("public_user");
  const errors = state.fieldErrors ?? {};
  const loginHref = callbackUrl ? `/login?callbackUrl=${encodeURIComponent(callbackUrl)}` : "/login";

  if (state.success) {
    return (
      <div className="space-y-4">
        <p role="status" className="rounded border border-green-700 bg-green-50 p-3 text-sm text-green-900">
          {state.success}
        </p>
        <Link href="/" className="font-semibold text-blue-800 underline">
          Kembali ke beranda
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <fieldset>
        <legend className="text-sm font-semibold">Daftar sebagai</legend>
        <div className="mt-1 flex gap-4">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="tipe"
              value="public_user"
              checked={tipe === "public_user"}
              onChange={() => setTipe("public_user")}
            />
            Pengguna Umum
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="tipe"
              value="auditor"
              checked={tipe === "auditor"}
              onChange={() => setTipe("auditor")}
            />
            Auditor
          </label>
        </div>
      </fieldset>

      <Field id="nama" label="Nama lengkap" autoComplete="name" error={errors.nama} />
      <Field id="email" label="Email" type="email" autoComplete="email" error={errors.email} />
      <Field
        id="password"
        label="Kata sandi (min. 8 karakter)"
        type="password"
        autoComplete="new-password"
        error={errors.password}
      />
      <Field
        id="konfirmasi"
        label="Konfirmasi kata sandi"
        type="password"
        autoComplete="new-password"
        error={errors.konfirmasi}
      />

      {tipe === "auditor" && (
        <div>
          <Field
            id="kredensial_url"
            label="Tautan identitas & kredensial penugasan"
            type="url"
            placeholder="https://..."
            error={errors.kredensial_url}
          />
          <p className="mt-1 text-xs text-gray-700">
            Akun auditor berstatus pending hingga disetujui Super Admin.
          </p>
        </div>
      )}

      {errors.form && <p className="text-sm text-red-700">{errors.form}</p>}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded bg-blue-800 px-4 py-2 font-semibold text-white hover:bg-blue-900 disabled:opacity-60"
      >
        {pending ? "Memproses..." : tipe === "auditor" ? "Ajukan Pendaftaran Auditor" : "Daftar"}
      </button>
      <p className="text-sm">
        Sudah punya akun?{" "}
        <Link href={loginHref} className="font-semibold text-blue-800 underline">
          Masuk
        </Link>
      </p>
    </form>
  );
}
