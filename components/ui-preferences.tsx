"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { formatDate } from "@/lib/labels";
import { localizeCampusText, localizeKnownSentence, type UiLanguage } from "@/lib/localization";
import { Icon } from "./icons";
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

/** Tanda centang untuk status "aktif": status tidak hanya dibedakan lewat warna. */
function CheckIcon() {
  return <Icon name="check" className="size-4" />;
}

// Tombol pilihan: aktif = latar brand + centang; tidak aktif = latar permukaan.
const toggleBase = "inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 px-3 text-base font-bold";
// Kontrol ini hanya dipakai di header gelap: tidak aktif = garis putih, aktif = blok aksen mint.
const toggleState = "bg-brand-strong text-on-brand hover:bg-brand aria-pressed:bg-accent-fill aria-pressed:text-on-accent";

export function UiControls() {
  const { language, setLanguage, highContrast, setHighContrast } = useUiPreferences();
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={language === "en" ? "Display preferences" : "Preferensi tampilan"}>
      <div className="inline-flex rounded-control border border-on-brand" role="group" aria-label={language === "en" ? "Language" : "Bahasa"}>
        <button type="button" aria-pressed={language === "id"} onClick={() => setLanguage("id")} className={`${toggleBase} ${toggleState} rounded-l-control`}>
          {language === "id" && <CheckIcon />}ID<span className="sr-only"> (<T id="Bahasa Indonesia" en="Indonesian" />)</span>
        </button>
        <button type="button" aria-pressed={language === "en"} onClick={() => setLanguage("en")} className={`${toggleBase} ${toggleState} rounded-r-control border-l border-on-brand`}>
          {language === "en" && <CheckIcon />}EN<span className="sr-only"> (<T id="Bahasa Inggris" en="English" />)</span>
        </button>
      </div>
      <button type="button" aria-pressed={highContrast} onClick={() => setHighContrast(!highContrast)} className={`${toggleBase} ${toggleState} rounded-control border border-on-brand`}>
        {highContrast ? <CheckIcon /> : <Icon name="contrast" className="size-4" />}
        {highContrast ? <T id="Kontras Tinggi: Aktif" en="High Contrast: On" /> : <T id="Kontras Tinggi" en="High Contrast" />}
      </button>
    </div>
  );
}
