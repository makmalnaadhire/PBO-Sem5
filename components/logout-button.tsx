"use client";

import { useEffect, useId, useRef, useState } from "react";
import { logout } from "@/app/actions/auth";
import { Icon } from "./icons";
import { T } from "./ui-preferences";

/** tone "dark" (bawaan) untuk latar header hijau tua; "light" untuk panel terang (menu akun desktop). Alur dialog tidak berubah. */
export function LogoutButton({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const descId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();

    const trigger = triggerRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>("button:not([disabled])");
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      trigger?.focus();
    };
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className={`inline-flex min-h-11 items-center gap-1.5 rounded-control border px-4 text-base font-semibold ${tone === "light" ? "border-outline bg-surface text-text hover:bg-surface-muted" : "border-on-brand text-on-brand hover:bg-brand"}`}
      >
        <Icon name="logout" className="size-5" />
        <T id="Keluar" en="Sign out" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-scrim p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descId}
            className="w-full max-w-sm overflow-hidden rounded-card border-2 border-outline bg-surface text-text shadow-overlay"
          >
            <div className="flex items-center gap-3 border-b-4 border-accent bg-brand-strong px-6 py-4 text-on-brand">
              <Icon name="logout" className="size-6" />
              <h2 id={titleId} className="text-lg font-bold">
                <T id="Apakah Anda yakin ingin keluar?" en="Are you sure you want to sign out?" />
              </h2>
            </div>
            <p id={descId} className="px-6 pt-4 text-base text-text-muted">
              <T id="Anda perlu masuk lagi untuk melapor, mengonfirmasi, atau mengelola audit." en="You will need to sign in again to report, confirm, or manage audits." />
            </p>
            <div className="flex flex-wrap justify-end gap-3 p-6">
              <button
                ref={cancelRef}
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-control border border-outline bg-surface px-4 text-base font-semibold text-text hover:bg-surface-muted"
              >
                <T id="Batal" en="Cancel" />
              </button>
              <form action={logout}>
                <button
                  type="submit"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-control bg-danger px-4 text-base font-semibold text-on-brand hover:bg-status-gagal"
                >
                  <Icon name="logout" className="size-5" />
                  <T id="Ya, Keluar" en="Yes, Sign Out" />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
