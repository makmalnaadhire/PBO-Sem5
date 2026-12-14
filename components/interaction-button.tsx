import Link from "next/link";
import type { ReactNode } from "react";
import type { Role } from "@/lib/session";

export type Viewer = { role: Role } | null;

const styles = {
  primary: "bg-brand text-on-brand hover:bg-brand-hover border-brand-ink",
  outline: "border-brand-ink text-brand-ink hover:bg-brand-soft",
} as const;

export function loginHref(callbackUrl: string) {
  return `/login?callbackUrl=${encodeURIComponent(callbackUrl)}`;
}

export function InteractionButton({
  viewer,
  callbackUrl,
  variant = "outline",
  children,
}: {
  viewer: Viewer;
  callbackUrl: string;
  variant?: keyof typeof styles;
  children: ReactNode;
}) {
  const base = "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-control border px-4 text-base font-semibold";

  if (!viewer) {
    return (
      <Link href={loginHref(callbackUrl)} className={`${base} ${styles[variant]}`}>
        {children}
      </Link>
    );
  }

  // Pengguna yang sudah login dilayani komponen interaksi aslinya
  // (ReportForm, ConfirmationButton, SavedInstitutionButton); tombol ini hanya Auth Gate untuk Guest.
  return null;
}
