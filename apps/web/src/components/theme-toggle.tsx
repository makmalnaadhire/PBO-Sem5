"use client";

import { useRef } from "react";
import { useMotion } from "@/lib/use-motion";

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => unknown;
};

export function ThemeToggle() {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const { motionEnabled } = useMotion();

  function applyTheme(nextTheme: string) {
    const root = document.documentElement;
    root.dataset.theme = nextTheme;
    try {
      localStorage.setItem("edutrax-theme", nextTheme);
    } catch {
      // Storage can be unavailable in private contexts; the toggle still works.
    }
  }

  function toggleTheme() {
    const root = document.documentElement;
    const nextTheme = root.dataset.theme === "dark" ? "light" : "dark";
    const doc = document as ViewTransitionDocument;
    const button = buttonRef.current;
    if (!motionEnabled || typeof doc.startViewTransition !== "function" || !button) {
      applyTheme(nextTheme);
      return;
    }

    const rect = button.getBoundingClientRect();
    const originX = rect.left + rect.width / 2;
    const originY = rect.top + rect.height / 2;
    const radius = Math.hypot(
      Math.max(originX, window.innerWidth - originX),
      Math.max(originY, window.innerHeight - originY),
    );
    root.style.setProperty("--theme-origin-x", `${originX}px`);
    root.style.setProperty("--theme-origin-y", `${originY}px`);
    root.style.setProperty("--theme-wipe-radius", `${radius}px`);
    doc.startViewTransition(() => applyTheme(nextTheme));
  }

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={toggleTheme}
      className="on-paint-control"
    >
      <span className="theme-label-light">Mode gelap</span>
      <span className="theme-label-dark">Mode terang</span>
    </button>
  );
}
