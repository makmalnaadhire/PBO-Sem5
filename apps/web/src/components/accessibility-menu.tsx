"use client";

import { useId, useRef, useState } from "react";
import { useMotion } from "@/lib/use-motion";
import { ModalDialog } from "./modal-dialog";

interface AccessibilityMenuProps {
  onPaint?: boolean;
  className?: string;
}

export function AccessibilityMenu({
  onPaint = true,
  className = "",
}: AccessibilityMenuProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const dialogId = useId();
  const radioName = useId();
  const { preference, effective, setPreference } = useMotion();

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`${onPaint ? "on-paint-control" : "btn-secondary btn-small"}${className ? ` ${className}` : ""}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? dialogId : undefined}
        onClick={() => setOpen((current) => !current)}
      >
        Aksesibilitas
      </button>

      {open && (
        <ModalDialog
          id={dialogId}
          labelledBy={titleId}
          describedBy={descriptionId}
          onClose={() => setOpen(false)}
          returnFocusRef={triggerRef}
          initialFocusSelector='input[type="radio"]:checked'
        >
          <div className="flex items-start justify-between gap-4">
            <h2
              id={titleId}
              className="text-xl font-extrabold tracking-[-0.02em]"
            >
              Pengaturan aksesibilitas
            </h2>
            <button
              type="button"
              className="btn-secondary btn-small"
              onClick={() => setOpen(false)}
            >
              Tutup
            </button>
          </div>
          <p id={descriptionId} className="mt-2 text-sm leading-6 text-muted">
            Pilihan ini tersimpan di perangkat ini dan langsung berlaku di
            semua halaman tanpa masuk akun.
          </p>

          <fieldset className="mt-5">
            <legend className="field-label">Animasi</legend>
            <div className="space-y-1">
              <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg px-1 py-2">
                <input
                  type="radio"
                  name={radioName}
                  value="system"
                  checked={preference === "system"}
                  onChange={() => setPreference("system")}
                  className="mt-1 h-5 w-5 shrink-0 accent-[var(--primary)]"
                />
                <span className="min-w-0">
                  <span className="block font-semibold">
                    Ikuti perangkat
                  </span>
                  <span className="block text-sm leading-5 text-muted">
                    Membaca setelan gerak perangkat dan mengikuti perubahannya.
                  </span>
                </span>
              </label>
              <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg px-1 py-2">
                <input
                  type="radio"
                  name={radioName}
                  value="reduced"
                  checked={preference === "reduced"}
                  onChange={() => setPreference("reduced")}
                  className="mt-1 h-5 w-5 shrink-0 accent-[var(--primary)]"
                />
                <span className="min-w-0">
                  <span className="block font-semibold">
                    Kurangi animasi
                  </span>
                  <span className="block text-sm leading-5 text-muted">
                    Menghapus transisi dan gerakan; pesan status tetap tampil.
                  </span>
                </span>
              </label>
              <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg px-1 py-2">
                <input
                  type="radio"
                  name={radioName}
                  value="full"
                  checked={preference === "full"}
                  onChange={() => setPreference("full")}
                  className="mt-1 h-5 w-5 shrink-0 accent-[var(--primary)]"
                />
                <span className="min-w-0">
                  <span className="block font-semibold">
                    Tampilkan animasi
                  </span>
                  <span className="block text-sm leading-5 text-muted">
                    Mengizinkan transisi dan gerakan di halaman.
                  </span>
                </span>
              </label>
            </div>
          </fieldset>

          <p role="status" className="mt-4 text-sm text-muted">
            Saat ini animasi{" "}
            {effective === "full" ? "ditampilkan" : "dikurangi"}.
          </p>
        </ModalDialog>
      )}
    </>
  );
}
