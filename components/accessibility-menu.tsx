"use client";

import { useId, type ReactNode } from "react";
import { Icon } from "./icons";
import { T, useUiPreferences, type Language, type TextSize } from "./ui-preferences";
import { useDisclosure } from "./use-disclosure";

const PANEL_ID = "accessibility-panel";

/**
 * Tombol "Aksesibilitas" + panel disclosure berisi preferensi tampilan.
 * Panel diposisikan relatif terhadap kontainer header (bukan tombolnya) agar muat di layar 375px.
 */
export function AccessibilityMenu() {
  const { open, toggle, close, buttonRef, wrapperRef } = useDisclosure();
  const prefs = useUiPreferences();
  const headingId = useId();

  return (
    <div ref={wrapperRef}>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={PANEL_ID}
        onClick={toggle}
        className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control border border-on-brand px-3 text-base font-bold text-on-brand hover:bg-brand aria-expanded:bg-brand"
      >
        <Icon name="accessible" className="size-6" />
        <span className="sr-only lg:not-sr-only"><T id="Aksesibilitas" en="Accessibility" /></span>
      </button>

      <div
        id={PANEL_ID}
        role="region"
        aria-labelledby={headingId}
        hidden={!open}
        className="absolute top-full right-4 z-40 mt-2 max-h-[calc(100dvh-6rem)] w-[min(24rem,calc(100vw-2rem))] overflow-y-auto rounded-card border-2 border-outline bg-surface p-card text-text shadow-overlay"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id={headingId} className="flex items-center gap-2 text-xl font-bold">
            <Icon name="accessible" className="size-6 text-brand-ink" />
            <T id="Aksesibilitas" en="Accessibility" />
          </h2>
          <button
            type="button"
            onClick={() => {
              close();
              buttonRef.current?.focus();
            }}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-control border border-outline text-text hover:bg-surface-muted"
          >
            <Icon name="close" className="size-5" />
            <span className="sr-only"><T id="Tutup menu Aksesibilitas" en="Close Accessibility menu" /></span>
          </button>
        </div>

        <div className="space-y-5">
          <RadioGroup<Language>
            name="pref-language"
            legend={<T id="Bahasa" en="Language" />}
            value={prefs.language}
            onChange={prefs.setLanguage}
            columns={2}
            options={[
              { value: "id", label: <T id="Indonesia (ID)" en="Indonesian (ID)" /> },
              { value: "en", label: <T id="Inggris (EN)" en="English (EN)" /> },
            ]}
          />

          <RadioGroup<TextSize>
            name="pref-text-size"
            legend={<T id="Ukuran teks" en="Text size" />}
            value={prefs.textSize}
            onChange={prefs.setTextSize}
            options={[
              { value: "normal", label: <T id="Normal (100%)" en="Normal (100%)" /> },
              { value: "besar", label: <T id="Besar (112,5%)" en="Large (112.5%)" /> },
              { value: "sangat-besar", label: <T id="Sangat Besar (125%)" en="Extra Large (125%)" /> },
            ]}
          />

          <div className="space-y-2 border-t border-border pt-4">
            <Switch label={<T id="Kontras Tinggi" en="High Contrast" />} checked={prefs.highContrast} onChange={prefs.setHighContrast} />
            <Switch label={<T id="Garis bawah semua tautan" en="Underline all links" />} checked={prefs.underlineLinks} onChange={prefs.setUnderlineLinks} />
            <Switch
              label={<T id="Kurangi animasi" en="Reduce motion" />}
              checked={prefs.reduceMotion}
              onChange={prefs.setReduceMotion}
              hint={<T id="Pengaturan “kurangi gerakan” di perangkat Anda selalu dihormati." en="Your device’s “reduce motion” setting is always respected." />}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Grup radio asli (bisa dipakai panah keyboard) dengan label terlihat. */
function RadioGroup<V extends string>({
  name,
  legend,
  value,
  onChange,
  options,
  columns = 1,
}: {
  name: string;
  legend: ReactNode;
  value: V;
  onChange: (value: V) => void;
  options: { value: V; label: ReactNode }[];
  columns?: 1 | 2;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-base font-bold">{legend}</legend>
      <div className={`grid gap-2 ${columns === 2 ? "grid-cols-2" : ""}`}>
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-control border border-outline bg-surface px-3 py-2 text-base font-semibold hover:bg-surface-muted has-checked:border-2 has-checked:border-brand-ink has-checked:bg-brand-soft"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="size-5 shrink-0 accent-brand-ink"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Saklar asli: <button role="switch" aria-checked>, label terlihat lewat <label htmlFor>. Status juga ditulis (Aktif/Mati). */
function Switch({ label, checked, onChange, hint }: { label: ReactNode; checked: boolean; onChange: (value: boolean) => void; hint?: ReactNode }) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="flex min-h-11 cursor-pointer items-center text-base font-semibold">{label}</label>
        <button
          id={id}
          type="button"
          role="switch"
          aria-checked={checked}
          aria-describedby={hint ? hintId : undefined}
          onClick={() => onChange(!checked)}
          className="group inline-flex min-h-11 shrink-0 items-center gap-2 rounded-control px-2 text-base font-semibold text-text hover:bg-surface-muted"
        >
          <span aria-hidden="true" className="w-16 text-right">
            {checked ? <T id="Aktif" en="On" /> : <T id="Mati" en="Off" />}
          </span>
          <span aria-hidden="true" className="relative inline-flex h-7 w-12 items-center rounded-pill border-2 border-outline bg-surface-muted transition-colors group-aria-checked:border-brand-ink group-aria-checked:bg-brand-ink">
            <span className="absolute left-0.5 size-5 rounded-full bg-outline transition-transform group-aria-checked:translate-x-5 group-aria-checked:bg-surface" />
          </span>
        </button>
      </div>
      {hint && <p id={hintId} className="mt-1 text-base text-text-muted">{hint}</p>}
    </div>
  );
}
