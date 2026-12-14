"use client";

import { useEffect, useId, useRef, useState } from "react";
import { logout } from "@/app/actions/auth";
import { Icon } from "./icons";
import { T } from "./ui-preferences";

export function LogoutButton() {
  const [open, setOpen] = useState(false);
  const titleId = useId();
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
        className="inline-flex min-h-11 items-center gap-1.5 rounded-control border border-on-brand px-4 text-base font-semibold text-on-brand hover:bg-brand"
      >
        <Icon name="logout" className="size-5" />
        <T id="Keluar" en="Sign out" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="w-full max-w-sm rounded-card bg-surface p-6 text-text shadow-overlay"
          >
            <h2 id={titleId} className="text-lg font-bold text-text">
              <T id="Apakah Anda yakin ingin keluar?" en="Are you sure you want to sign out?" />
            </h2>
            <div className="mt-6 flex justify-end gap-3">
              <button
                ref={cancelRef}
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex min-h-11 items-center rounded-control border border-border-strong px-4 text-base font-semibold hover:bg-surface-muted"
              >
                <T id="Batal" en="Cancel" />
              </button>
              <form action={logout}>
                <button
                  type="submit"
                  className="inline-flex min-h-11 items-center rounded-control bg-danger px-4 text-base font-semibold text-on-brand hover:bg-status-gagal"
                >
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
