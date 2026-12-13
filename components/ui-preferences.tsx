"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { formatDate } from "@/lib/labels";
import { localizeCampusText, type UiLanguage } from "@/lib/localization";

export type Language = UiLanguage;
type UiPreferences = { language: Language; highContrast: boolean; setLanguage: (language: Language) => void; setHighContrast: (enabled: boolean) => void };
const UiContext = createContext<UiPreferences | null>(null);

export function UiPreferencesProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>("id");
  const [highContrast, setHighContrast] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const savedLanguage = localStorage.getItem("edutrax-language");
    const savedContrast = localStorage.getItem("edutrax-high-contrast");
    if (savedLanguage === "id" || savedLanguage === "en") setLanguage(savedLanguage);
    if (savedContrast === "true") setHighContrast(true);
    setReady(true);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dataset.highContrast = highContrast ? "true" : "false";
    if (ready) {
      localStorage.setItem("edutrax-language", language);
      localStorage.setItem("edutrax-high-contrast", String(highContrast));
    }
  }, [language, highContrast, ready]);

  return <UiContext.Provider value={{ language, highContrast, setLanguage, setHighContrast }}>{children}</UiContext.Provider>;
}

export function useUiPreferences() {
  const value = useContext(UiContext);
  if (!value) throw new Error("useUiPreferences harus berada di dalam UiPreferencesProvider");
  return value;
}

export function T({ id, en }: { id: string; en: string }) {
  const { language } = useUiPreferences();
  return language === "en" ? en : id;
}

export function LocalizedText({ text }: { text: string }) {
  const { language } = useUiPreferences();
  return localizeCampusText(text, language);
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
