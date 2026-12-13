"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { formatDate } from "@/lib/labels";
import { localizeCampusText, localizeKnownSentence, type UiLanguage } from "@/lib/localization";
import { localizeMessage } from "@/lib/messages";

export type Language = UiLanguage;

// Preferensi disimpan di store eksternal (localStorage) dan dibaca lewat useSyncExternalStore.
// Selama hydration, setiap komponen — termasuk yang berada di dalam <Suspense> dan hydrate belakangan —
// memakai snapshot server ("id", kontras normal) sehingga cocok dengan HTML dari server,
// lalu React otomatis merender ulang dengan nilai tersimpan. Ini mencegah hydration mismatch.
const LANGUAGE_KEY = "edutrax-language";
const CONTRAST_KEY = "edutrax-high-contrast";
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === LANGUAGE_KEY || event.key === CONTRAST_KEY) listener();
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

function readHighContrast(): boolean {
  try {
    return localStorage.getItem(CONTRAST_KEY) === "true";
  } catch {
    return false;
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

export function UiPreferencesProvider({ children }: { children: ReactNode }) {
  const { language, highContrast } = useUiPreferences();

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dataset.highContrast = highContrast ? "true" : "false";
  }, [language, highContrast]);

  return children;
}

export function useUiPreferences() {
  const language = useSyncExternalStore(subscribe, readLanguage, () => "id" as Language);
  const highContrast = useSyncExternalStore(subscribe, readHighContrast, () => false);
  return { language, highContrast, setLanguage, setHighContrast };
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

export function UiControls() {
  const { language, setLanguage, highContrast, setHighContrast } = useUiPreferences();
  return (
    <div className="flex flex-wrap items-center gap-2" aria-label={language === "en" ? "Display preferences" : "Preferensi tampilan"}>
      <div className="inline-flex rounded border border-gray-500" role="group" aria-label={language === "en" ? "Language" : "Bahasa"}>
        <button type="button" aria-pressed={language === "id"} onClick={() => setLanguage("id")} className="px-2 py-1 text-xs font-bold">ID</button>
        <button type="button" aria-pressed={language === "en"} onClick={() => setLanguage("en")} className="border-l border-gray-500 px-2 py-1 text-xs font-bold">EN</button>
      </div>
      <button type="button" aria-pressed={highContrast} onClick={() => setHighContrast(!highContrast)} className="rounded border border-gray-700 px-2 py-1 text-xs font-semibold">
        {language === "en" ? (highContrast ? "High Contrast: On" : "High Contrast") : (highContrast ? "Kontras Tinggi: Aktif" : "Kontras Tinggi")}
      </button>
    </div>
  );
}
