"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, type AuthState } from "@/app/actions/auth";
import { Icon } from "@/components/icons";
import { Msg, T } from "@/components/ui-preferences";

const initial: AuthState = {};

export function LoginForm({ callbackUrl }: { callbackUrl: string }) {
  const [state, action, pending] = useActionState(login, initial);
  const registerHref = callbackUrl
    ? `/register?callbackUrl=${encodeURIComponent(callbackUrl)}`
    : "/register";

  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      {state.error && (
        <p role="alert" className="flex items-start gap-2 rounded-control border border-status-gagal-border bg-status-gagal-bg p-3 text-base font-semibold text-status-gagal">
          <Icon name="warning" className="mt-0.5 size-5" />
          <Msg text={state.error} />
        </p>
      )}
      <div>
        <label htmlFor="email" className="block text-base font-semibold">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={!!state.fieldErrors?.email}
          aria-describedby={state.fieldErrors?.email ? "email-error" : undefined}
          className="mt-1.5 min-h-11 w-full rounded-control border border-outline bg-surface px-3 py-2 text-base aria-invalid:border-2 aria-invalid:border-danger"
        />
        {state.fieldErrors?.email && <p id="email-error" className="mt-1.5 flex items-start gap-1.5 text-base font-medium text-danger"><Icon name="warning" className="mt-0.5 size-5" /><Msg text={state.fieldErrors.email} /></p>}
      </div>
      <div>
        <label htmlFor="password" className="block text-base font-semibold">
          <T id="Kata sandi" en="Password" />
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={!!state.fieldErrors?.password}
          aria-describedby={state.fieldErrors?.password ? "password-error" : undefined}
          className="mt-1.5 min-h-11 w-full rounded-control border border-outline bg-surface px-3 py-2 text-base aria-invalid:border-2 aria-invalid:border-danger"
        />
        {state.fieldErrors?.password && (
          <p id="password-error" className="mt-1.5 flex items-start gap-1.5 text-base font-medium text-danger"><Icon name="warning" className="mt-0.5 size-5" /><Msg text={state.fieldErrors.password} /></p>
        )}
      </div>
      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-control bg-brand px-4 text-base font-semibold text-on-brand hover:bg-brand-hover disabled:opacity-60"
      >
        <Icon name="login" className="size-5" />
        {pending ? <T id="Memproses..." en="Signing in..." /> : <T id="Masuk" en="Sign in" />}
      </button>
      <p className="border-t border-border pt-4 text-base">
        <T id="Belum punya akun?" en="Don't have an account?" />{" "}
        <Link href={registerHref} className="inline-flex min-h-11 items-center rounded-control px-1 font-semibold text-brand-ink underline underline-offset-4 hover:bg-brand-soft">
          <T id="Daftar" en="Register" />
        </Link>
      </p>
    </form>
  );
}
