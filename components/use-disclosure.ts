"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Perilaku panel disclosure di header (menu Aksesibilitas, menu akun, menu mobile):
 * - Esc menutup panel dan mengembalikan fokus ke tombol pemicu;
 * - klik/sentuh di luar pembungkus (tombol + panel) menutup panel tanpa memindahkan fokus.
 * Esc diabaikan selama dialog modal (mis. konfirmasi Keluar) terbuka, supaya dialog itu
 * yang menangani Esc lebih dulu dan panel tidak ikut tertutup.
 */
export function useDisclosure() {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setOpen(false), []);
  const toggle = useCallback(() => setOpen((value) => !value), []);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      setOpen(false);
      buttonRef.current?.focus();
    }

    function onPointerDown(event: PointerEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) setOpen(false);
    }

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  return { open, setOpen, close, toggle, buttonRef, wrapperRef };
}
