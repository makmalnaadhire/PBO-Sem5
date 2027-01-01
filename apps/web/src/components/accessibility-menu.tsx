"use client";

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { createPortal } from "react-dom";
import { resetMotionPreference } from "@/lib/motion";
import {
  resetTextPreferences,
  type TextSizePreference,
  type TextSpacingPreference,
} from "@/lib/text-preferences";
import { resetThemePreference, type ThemePreference } from "@/lib/theme";
import { useMotion } from "@/lib/use-motion";
import { useTextPreferences } from "@/lib/use-text-preferences";
import { useTheme } from "@/lib/use-theme";
import { ModalDialog } from "./modal-dialog";

interface AccessibilityMenuProps {
  onPaint?: boolean;
  className?: string;
  /** Tampilkan tulisan "Tampilan" di samping ikon mulai 900px. */
  showLabel?: boolean;
}

const THEME_OPTIONS: Array<{ value: ThemePreference; label: string }> = [
  { value: "light", label: "Terang" },
  { value: "dark", label: "Gelap" },
  { value: "system", label: "Ikuti perangkat" },
];

const TEXT_SIZE_OPTIONS: Array<{
  value: TextSizePreference;
  label: string;
  percent: string;
}> = [
  { value: "normal", label: "Normal", percent: "100%" },
  { value: "large", label: "Besar", percent: "115%" },
  { value: "xlarge", label: "Sangat besar", percent: "130%" },
];

const TEXT_SPACING_OPTIONS: Array<{
  value: TextSpacingPreference;
  label: string;
}> = [
  { value: "normal", label: "Normal" },
  { value: "loose", label: "Longgar" },
];

function AccessibilityIcon() {
  return (
    <svg
      width="1.375rem"
      height="1.375rem"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="12" r="9.5" />
      <circle cx="12" cy="8" r="2" />
      <path d="M12 10v4.4" />
      <path d="M12 11.2 7.1 9.8" />
      <path d="M12 11.2l4.9-1.4" />
      <path d="M12 14.4 9.5 18" />
      <path d="M12 14.4l2.5 3.6" />
    </svg>
  );
}

export function AccessibilityMenu({
  onPaint = true,
  className = "",
  showLabel = false,
}: AccessibilityMenuProps) {
  const [open, setOpen] = useState(false);
  const [tooltipVisible, setTooltipVisible] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const dialogId = useId();
  const tooltipId = useId();
  const themeRadioName = useId();
  const motionRadioName = useId();
  const textSizeRadioName = useId();
  const textSpacingRadioName = useId();
  const motion = useMotion();
  const theme = useTheme();
  const text = useTextPreferences();

  useLayoutEffect(() => {
    if (!tooltipVisible) {
      return;
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setTooltipVisible(false);
      }
    }
    function updatePosition() {
      const trigger = triggerRef.current;
      const tooltip = tooltipRef.current;
      if (!trigger || !tooltip) {
        return;
      }
      const triggerRect = trigger.getBoundingClientRect();
      const tooltipWidth = tooltip.offsetWidth;
      const tooltipHeight = tooltip.offsetHeight;
      const margin = 8;
      const left = Math.min(
        Math.max(margin, triggerRect.left + triggerRect.width / 2 - tooltipWidth / 2),
        Math.max(margin, window.innerWidth - tooltipWidth - margin),
      );
      let top = triggerRect.bottom + margin;
      if (top + tooltipHeight > window.innerHeight - margin) {
        top = Math.max(margin, triggerRect.top - tooltipHeight - margin);
      }
      tooltip.style.left = `${left}px`;
      tooltip.style.top = `${top}px`;
      tooltip.style.visibility = "visible";
    }
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [tooltipVisible]);

  function closeTooltip() {
    setTooltipVisible(false);
  }

  function handleTriggerClick(event: MouseEvent<HTMLButtonElement>) {
    closeTooltip();
    if (!open) {
      event.currentTarget.focus();
    }
    setOpen((current) => !current);
  }

  function handleThemeSelection(
    preference: ThemePreference,
    input: HTMLInputElement,
  ) {
    const rect = input.getBoundingClientRect();
    theme.setPreference(preference, {
      origin: {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      },
    });
  }

  function resetPreferences() {
    resetThemePreference();
    resetMotionPreference();
    resetTextPreferences();
  }

  const tooltip =
    tooltipVisible && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={tooltipRef}
            id={tooltipId}
            role="tooltip"
            className="surface-panel pointer-events-none fixed z-[70] w-max max-w-[calc(100vw-1rem)] px-3 py-2 text-sm font-semibold text-text shadow-lg"
            style={{ left: 0, top: 0, visibility: "hidden" }}
          >
            Tampilan dan aksesibilitas
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`accessibility-trigger${showLabel ? " accessibility-trigger--labelled" : ""}${onPaint ? " on-paint-control" : " btn-secondary btn-small"}${className ? ` ${className}` : ""}`}
        aria-label="Tampilan dan aksesibilitas"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? dialogId : undefined}
        onClick={handleTriggerClick}
        onMouseEnter={() => {
          if (!open) {
            setTooltipVisible(true);
          }
        }}
        onMouseLeave={closeTooltip}
        onFocus={() => {
          if (!open) {
            setTooltipVisible(true);
          }
        }}
        onBlur={closeTooltip}
      >
        <AccessibilityIcon />
        {showLabel && (
          <span className="accessibility-trigger-label">Tampilan</span>
        )}
      </button>
      {tooltip}

      {open && (
        <ModalDialog
          id={dialogId}
          labelledBy={titleId}
          describedBy={descriptionId}
          onClose={() => setOpen(false)}
          returnFocusRef={triggerRef}
          initialFocusSelector='input[type="radio"]:checked'
          panelClassName="surface-panel flex max-h-[calc(100dvh-2rem)] w-full max-w-xl flex-col overflow-hidden p-0 text-text"
        >
          <div className="flex shrink-0 flex-wrap items-start justify-between gap-x-3 gap-y-2 border-b border-line px-5 py-4">
            <h2
              id={titleId}
              className="min-w-0 flex-auto basis-full break-normal text-xl leading-tight font-extrabold tracking-[-0.02em] sm:basis-auto"
            >
              Tampilan dan aksesibilitas
            </h2>
            <button
              type="button"
              className="btn-secondary btn-small ml-auto shrink-0"
              onClick={() => setOpen(false)}
            >
              Tutup
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">
            <p id={descriptionId} className="text-sm leading-6 text-muted">
              Tersimpan di perangkat ini dan langsung berlaku.
            </p>

            <fieldset className="mt-4">
              <legend className="field-label">Tema</legend>
              <div className="grid grid-cols-1 gap-2 min-[560px]:grid-cols-3">
                {THEME_OPTIONS.map((option) => (
                  <label
                    key={option.value}
                    className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-line px-2.5 py-2 text-sm"
                  >
                    <input
                      type="radio"
                      name={themeRadioName}
                      value={option.value}
                      checked={theme.preference === option.value}
                      onChange={(event) =>
                        handleThemeSelection(option.value, event.currentTarget)
                      }
                      className="h-5 w-5 shrink-0 accent-[var(--primary)]"
                    />
                    <span className="min-w-0 font-semibold leading-tight">
                      {option.label}
                    </span>
                  </label>
                ))}
              </div>
              {theme.preference === "system" && (
                <p role="status" className="mt-2 text-sm text-muted">
                  Saat ini: {theme.effective === "dark" ? "Gelap" : "Terang"}
                </p>
              )}
            </fieldset>

            <fieldset className="mt-5">
              <legend className="field-label">Animasi</legend>
              <div className="space-y-1">
                <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg px-1 py-2">
                  <input
                    type="radio"
                    name={motionRadioName}
                    value="system"
                    checked={motion.preference === "system"}
                    onChange={() => motion.setPreference("system")}
                    className="mt-1 h-5 w-5 shrink-0 accent-[var(--primary)]"
                  />
                  <span className="min-w-0">
                    <span className="block font-semibold">
                      Ikuti perangkat
                    </span>
                    <span className="block text-sm leading-5 text-muted">
                      Sesuai setelan perangkat.
                    </span>
                  </span>
                </label>
                <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg px-1 py-2">
                  <input
                    type="radio"
                    name={motionRadioName}
                    value="reduced"
                    checked={motion.preference === "reduced"}
                    onChange={() => motion.setPreference("reduced")}
                    className="mt-1 h-5 w-5 shrink-0 accent-[var(--primary)]"
                  />
                  <span className="min-w-0">
                    <span className="block font-semibold">
                      Kurangi animasi
                    </span>
                    <span className="block text-sm leading-5 text-muted">
                      Tanpa transisi dan gerakan.
                    </span>
                  </span>
                </label>
                <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg px-1 py-2">
                  <input
                    type="radio"
                    name={motionRadioName}
                    value="full"
                    checked={motion.preference === "full"}
                    onChange={() => motion.setPreference("full")}
                    className="mt-1 h-5 w-5 shrink-0 accent-[var(--primary)]"
                  />
                  <span className="min-w-0">
                    <span className="block font-semibold">
                      Tampilkan animasi
                    </span>
                    <span className="block text-sm leading-5 text-muted">
                      Izinkan transisi dan gerakan.
                    </span>
                  </span>
                </label>
              </div>
              <p role="status" className="mt-2 text-sm text-muted">
                Saat ini animasi{" "}
                {motion.effective === "full" ? "ditampilkan" : "dikurangi"}.
              </p>
            </fieldset>

            <fieldset className="mt-5">
              <legend className="field-label">Ukuran teks</legend>
              <div className="grid grid-cols-1 gap-2 min-[560px]:grid-cols-3">
                {TEXT_SIZE_OPTIONS.map((option) => (
                  <label
                    key={option.value}
                    className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-line px-2.5 py-2 text-sm"
                  >
                    <input
                      type="radio"
                      name={textSizeRadioName}
                      value={option.value}
                      checked={text.textSize === option.value}
                      onChange={() => text.setTextSize(option.value)}
                      className="h-5 w-5 shrink-0 accent-[var(--primary)]"
                    />
                    <span className="min-w-0 font-semibold leading-tight">
                      {option.label}{" "}
                      <span className="font-normal text-muted">
                        {option.percent}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="mt-5">
              <legend className="field-label">Jarak teks</legend>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))] gap-2">
                {TEXT_SPACING_OPTIONS.map((option) => (
                  <label
                    key={option.value}
                    className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-line px-2.5 py-2 text-sm"
                  >
                    <input
                      type="radio"
                      name={textSpacingRadioName}
                      value={option.value}
                      checked={text.textSpacing === option.value}
                      onChange={() => text.setTextSpacing(option.value)}
                      className="h-5 w-5 shrink-0 accent-[var(--primary)]"
                    />
                    <span className="min-w-0 font-semibold">
                      {option.label}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="mt-5">
              <legend className="field-label">Tautan</legend>
              <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg px-1 py-2">
                <input
                  type="checkbox"
                  checked={text.underlineLinks}
                  onChange={(event) => text.setUnderlineLinks(event.target.checked)}
                  className="mt-1 h-5 w-5 shrink-0 accent-[var(--primary)]"
                />
                <span className="min-w-0">
                  <span className="block font-semibold">
                    Garis bawahi semua tautan
                  </span>
                  <span className="block text-xs leading-5 text-muted">
                    Navigasi dan kartu, bukan tombol.
                  </span>
                </span>
              </label>
            </fieldset>

            <button
              type="button"
              className="btn-secondary mt-5 w-full"
              onClick={resetPreferences}
            >
              Kembalikan ke bawaan
            </button>
          </div>
        </ModalDialog>
      )}
    </>
  );
}
