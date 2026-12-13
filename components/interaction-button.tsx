import Link from "next/link";
import type { ReactNode } from "react";
import type { Role } from "@/lib/session";

export type Viewer = { role: Role } | null;

const styles = {
  primary: "bg-blue-800 text-white hover:bg-blue-900 border-blue-800",
  outline: "border-blue-800 text-blue-800 hover:bg-blue-50",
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
  const base = "inline-flex items-center justify-center rounded border px-3 py-1.5 text-sm font-semibold";

  if (!viewer) {
    return (
      <Link href={loginHref(callbackUrl)} className={`${base} ${styles[variant]}`}>
        {children}
      </Link>
    );
  }

  if (viewer.role !== "public_user") return null;

  return (
    <button
      type="button"
      disabled
      title="Fitur ini akan aktif pada pembaruan berikutnya"
      className={`${base} cursor-not-allowed border-gray-400 bg-gray-100 text-gray-600`}
    >
      {children}
    </button>
  );
}
