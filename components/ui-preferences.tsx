"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { formatDate } from "@/lib/labels";
import { localizeCampusText, localizeKnownSentence, type UiLanguage } from "@/lib/localization";
import { localizeMessage } from "@/lib/messages";
import { applyStoredPreferences, PREF_ATTRS, PREF_KEYS, TEXT_SIZES } from "@/lib/ui-preferences-config";

export type Language = UiLanguage;

/** Ukuran teks root: normal 100%, besar 112.5%, sangat besar 125% (lihat globals.css). */
export type TextSize = (typeof TEXT_SIZES)[number];

// Preferensi disimpan di store eksternal (localStorage) dan dibaca lewat useSyncExternalStore.
// Selama hydration, setiap komponen — termasuk yang berada di dalam <Suspense> dan hydrate belakangan —
// memakai snapshot server (nilai bawaan: "id", kontras normal, teks normal, tanpa garis bawah paksa,
// animasi normal) sehingga cocok dengan HTML dari server, lalu React otomatis merender ulang
// dengan nilai tersimpan. Ini mencegah hydration mismatch.
// Kunci & atribut berasal dari lib/ui-preferences-config.ts (sumber yang sama dengan script inline di <head>).
const LANGUAGE_KEY = PREF_KEYS.language;
const CONTRAST_KEY = PREF_KEYS.highContrast;
const TEXT_SIZE_KEY = PREF_KEYS.textSize;
const UNDERLINE_KEY = PREF_KEYS.underlineLinks;
const MOTION_KEY = PREF_KEYS.reduceMotion;
const ALL_KEYS: string[] = Object.values(PREF_KEYS);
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
    return (TEXT_SIZES as readonly string[]).includes(value ?? "") ? (value as TextSize) : TEXT_SIZES[0];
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

  // Sebelum paint pertama, script inline di <head> sudah memasang atribut <html> dari localStorage.
  // Effect ini menangani perubahan saat runtime. Ia membaca langsung dari localStorage (bukan dari nilai
  // render), sehingga render hydration yang masih memakai snapshot server tidak sempat menimpa
  // atribut yang benar dengan nilai bawaan (penyebab kedipan).
  useEffect(() => {
    applyStoredPreferences(PREF_KEYS, PREF_ATTRS, TEXT_SIZES);
  }, [language, highContrast, textSize, underlineLinks, reduceMotion]);

  return children;
}

export function useUiPreferences() {
  const language = useSyncExternalStore(subscribe, readLanguage, () => "id" as Language);
  const highContrast = useSyncExternalStore(subscribe, readHighContrast, () => false);
  const textSize = useSyncExternalStore(subscribe, readTextSize, () => TEXT_SIZES[0] as TextSize);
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

/**
 * Teks dwibahasa tanpa kedipan: kedua versi dirender sekaligus dan CSS di globals.css
 * menyembunyikan versi yang tidak aktif berdasarkan <html lang> (dipasang script inline di <head>
 * sebelum paint). Output tidak bergantung pada state, sehingga HTML server = render hydration
 * (tanpa mismatch) dan teks EN langsung tampil tanpa menunggu JavaScript.
 * Versi tersembunyi memakai display:none, jadi tidak dibaca pembaca layar dan tidak ikut "Cari di halaman".
 */
function Dual({ id, en }: { id: string; en: string }) {
  if (id === en) return id;
  return (
    <>
      <span data-i18n="id">{id}</span>
      <span data-i18n="en">{en}</span>
    </>
  );
}

export function T({ id, en }: { id: string; en: string }) {
  return <Dual id={id} en={en} />;
}

/**
 * Khusus isi <option>: elemen <option> hanya boleh berisi teks (parser HTML membuang <span> di dalamnya),
 * jadi di sini bahasa tetap dipilih lewat state seperti sebelumnya.
 */
export function TOption({ id, en }: { id: string; en: string }) {
  const { language } = useUiPreferences();
  return language === "en" ? en : id;
}

export function LocalizedText({ text }: { text: string }) {
  return <Dual id={localizeCampusText(text, "id")} en={localizeCampusText(text, "en")} />;
}

/** Khusus isi <option> (lihat TOption). */
export function LocalizedTextOption({ text }: { text: string }) {
  const { language } = useUiPreferences();
  return localizeCampusText(text, language);
}

/** Menampilkan pesan server action/Zod (sumber Bahasa Indonesia) sesuai bahasa aktif. */
export function Msg({ text }: { text: string }) {
  return <Dual id={localizeMessage(text, "id")} en={localizeMessage(text, "en")} />;
}

/** Catatan temuan: hanya kalimat seed yang dikenal yang diterjemahkan; catatan auditor tetap utuh. */
export function LocalizedNote({ text }: { text: string }) {
  return <Dual id={localizeKnownSentence(text, "id")} en={localizeKnownSentence(text, "en")} />;
}

export function LocalizedDate({ date }: { date: Date | null | undefined }) {
  return <Dual id={formatDate(date, "id")} en={formatDate(date, "en")} />;
}
