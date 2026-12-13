"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, type AuthState } from "@/app/actions/auth";
import { Msg, T, useUiPreferences } from "@/components/ui-preferences";

const initial: AuthState = {};

export function LoginForm({ callbackUrl }: { callbackUrl: string }) {
  const [state, action, pending] = useActionState(login, initial);
  const { language } = useUiPreferences();
  const registerHref = callbackUrl
    ? `/register?callbackUrl=${encodeURIComponent(callbackUrl)}`
    : "/register";

  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      {state.error && (
        <p role="alert" className="rounded border border-red-600 bg-red-50 p-3 text-sm text-red-800">
          <Msg text={state.error} />
        </p>
      )}
      <div>
        <label htmlFor="email" className="block text-sm font-semibold">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={!!state.fieldErrors?.email}
          className="mt-1 w-full rounded border border-gray-500 px-3 py-2"
        />
        {state.fieldErrors?.email && <p className="mt-1 text-sm text-red-700"><Msg text={state.fieldErrors.email} /></p>}
      </div>
      <div>
        <label htmlFor="password" className="block text-sm font-semibold">
          <T id="Kata sandi" en="Password" />
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={!!state.fieldErrors?.password}
          className="mt-1 w-full rounded border border-gray-500 px-3 py-2"
        />
        {state.fieldErrors?.password && (
          <p className="mt-1 text-sm text-red-700"><Msg text={state.fieldErrors.password} /></p>
        )}
      </div>
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded bg-blue-800 px-4 py-2 font-semibold text-white hover:bg-blue-900 disabled:opacity-60"
      >
        {pending ? (language === "en" ? "Signing in..." : "Memproses...") : <T id="Masuk" en="Sign in" />}
      </button>
      <p className="text-sm">
        <T id="Belum punya akun?" en="Don't have an account?" />{" "}
        <Link href={registerHref} className="font-semibold text-blue-800 underline">
          <T id="Daftar" en="Register" />
        </Link>
      </p>
    </form>
  );
}
