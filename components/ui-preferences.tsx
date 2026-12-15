"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { formatDate } from "@/lib/labels";
import { localizeCampusText, localizeKnownSentence, type UiLanguage } from "@/lib/localization";
import { localizeMessage } from "@/lib/messages";

export type Language = UiLanguage;

/** Ukuran teks root: normal 100%, besar 112.5%, sangat besar 125% (lihat globals.css). */
export type TextSize = "normal" | "besar" | "sangat-besar";

// Preferensi disimpan di store eksternal (localStorage) dan dibaca lewat useSyncExternalStore.
// Selama hydration, setiap komponen — termasuk yang berada di dalam <Suspense> dan hydrate belakangan —
// memakai snapshot server (nilai bawaan: "id", kontras normal, teks normal, tanpa garis bawah paksa,
// animasi normal) sehingga cocok dengan HTML dari server, lalu React otomatis merender ulang
// dengan nilai tersimpan. Ini mencegah hydration mismatch.
const LANGUAGE_KEY = "edutrax-language";
const CONTRAST_KEY = "edutrax-high-contrast";
const TEXT_SIZE_KEY = "edutrax-text-size";
const UNDERLINE_KEY = "edutrax-underline-links";
const MOTION_KEY = "edutrax-reduce-motion";
const ALL_KEYS = [LANGUAGE_KEY, CONTRAST_KEY, TEXT_SIZE_KEY, UNDERLINE_KEY, MOTION_KEY];
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key && ALL_KEYS.includes(event.key)) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function readLanguage(): Language {
  try {
    return localStorage.getItem(LANGUAGE_KEY) === "en" ? "en" : "id";
  } catch {
    return "id";
  }
}

function readFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) === "true";
  } catch {
    return false;
  }
}

const readHighContrast = () => readFlag(CONTRAST_KEY);
const readUnderlineLinks = () => readFlag(UNDERLINE_KEY);
const readReduceMotion = () => readFlag(MOTION_KEY);

function readTextSize(): TextSize {
  try {
    const value = localStorage.getItem(TEXT_SIZE_KEY);
    return value === "besar" || value === "sangat-besar" ? value : "normal";
  } catch {
    return "normal";
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // localStorage tidak tersedia (mis. mode privat); preferensi tidak disimpan.
  }
  listeners.forEach((listener) => listener());
}

function setLanguage(language: Language) {
  write(LANGUAGE_KEY, language);
}

function setHighContrast(enabled: boolean) {
  write(CONTRAST_KEY, String(enabled));
}

function setTextSize(size: TextSize) {
  write(TEXT_SIZE_KEY, size);
}

function setUnderlineLinks(enabled: boolean) {
  write(UNDERLINE_KEY, String(enabled));
}

function setReduceMotion(enabled: boolean) {
  write(MOTION_KEY, String(enabled));
}

export function UiPreferencesProvider({ children }: { children: ReactNode }) {
  const { language, highContrast, textSize, underlineLinks, reduceMotion } = useUiPreferences();

  // Atribut di <html> diset setelah hydration (sama seperti sebelumnya), jadi tidak ada mismatch.
  useEffect(() => {
    const root = document.documentElement;
    root.lang = language;
    root.dataset.highContrast = highContrast ? "true" : "false";
    root.dataset.textSize = textSize;
    root.dataset.underlineLinks = underlineLinks ? "true" : "false";
    root.dataset.reduceMotion = reduceMotion ? "true" : "false";
  }, [language, highContrast, textSize, underlineLinks, reduceMotion]);

  return children;
}

export function useUiPreferences() {
  const language = useSyncExternalStore(subscribe, readLanguage, () => "id" as Language);
  const highContrast = useSyncExternalStore(subscribe, readHighContrast, () => false);
  const textSize = useSyncExternalStore(subscribe, readTextSize, () => "normal" as TextSize);
  const underlineLinks = useSyncExternalStore(subscribe, readUnderlineLinks, () => false);
  const reduceMotion = useSyncExternalStore(subscribe, readReduceMotion, () => false);
  return {
    language, setLanguage,
    highContrast, setHighContrast,
    textSize, setTextSize,
    underlineLinks, setUnderlineLinks,
    reduceMotion, setReduceMotion,
  };
}

export function T({ id, en }: { id: string; en: string }) {
  const { language } = useUiPreferences();
  return language === "en" ? en : id;
}

export function LocalizedText({ text }: { text: string }) {
  const { language } = useUiPreferences();
  return localizeCampusText(text, language);
}

/** Menampilkan pesan server action/Zod (sumber Bahasa Indonesia) sesuai bahasa aktif. */
export function Msg({ text }: { text: string }) {
  const { language } = useUiPreferences();
  return localizeMessage(text, language);
}

/** Catatan temuan: hanya kalimat seed yang dikenal yang diterjemahkan; catatan auditor tetap utuh. */
export function LocalizedNote({ text }: { text: string }) {
  const { language } = useUiPreferences();
  return localizeKnownSentence(text, language);
}

export function LocalizedDate({ date }: { date: Date | null | undefined }) {
  const { language } = useUiPreferences();
  return formatDate(date, language);
}
