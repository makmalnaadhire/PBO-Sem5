/**
 * Satu sumber untuk preferensi tampilan: kunci localStorage, nama atribut di <html>,
 * dan fungsi yang memasangnya. Dipakai oleh:
 * - script inline di <head> (app/layout.tsx), yang berjalan sebelum paint pertama;
 * - UiPreferencesProvider (components/ui-preferences.tsx) untuk perubahan saat runtime.
 * Modul ini sengaja tanpa "use client" agar bisa diimpor oleh Server Component (layout).
 */

export const PREF_KEYS = {
  language: "edutrax-language",
  highContrast: "edutrax-high-contrast",
  textSize: "edutrax-text-size",
  underlineLinks: "edutrax-underline-links",
  reduceMotion: "edutrax-reduce-motion",
} as const;

export const PREF_ATTRS = {
  highContrast: "data-high-contrast",
  textSize: "data-text-size",
  underlineLinks: "data-underline-links",
  reduceMotion: "data-reduce-motion",
} as const;

/** Ukuran teks root: normal 100%, besar 112.5%, sangat besar 125% (lihat globals.css). Elemen pertama = bawaan. */
export const TEXT_SIZES = ["normal", "besar", "sangat-besar"] as const;

/**
 * Membaca preferensi tersimpan lalu memasang lang + atribut data-* di <html>.
 * PENTING: fungsi ini diserialisasi lewat toString() ke script inline, jadi harus mandiri:
 * jangan merujuk variabel/impor dari luar; semua masukan lewat parameter.
 */
export function applyStoredPreferences(keys: typeof PREF_KEYS, attrs: typeof PREF_ATTRS, sizes: readonly string[]) {
  const root = document.documentElement;
  const read = (key: string) => {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null; // localStorage tidak tersedia (mis. mode privat): pakai nilai bawaan.
    }
  };
  const flag = (key: string) => (read(key) === "true" ? "true" : "false");
  const size = read(keys.textSize);

  root.lang = read(keys.language) === "en" ? "en" : "id";
  root.setAttribute(attrs.highContrast, flag(keys.highContrast));
  root.setAttribute(attrs.textSize, size && sizes.indexOf(size) > -1 ? size : sizes[0]);
  root.setAttribute(attrs.underlineLinks, flag(keys.underlineLinks));
  root.setAttribute(attrs.reduceMotion, flag(keys.reduceMotion));
}

/** Isi script inline untuk <head>. Dibungkus try/catch agar galat apa pun tidak menghentikan halaman. */
export const PREFERENCES_SCRIPT = `(function(){try{(${applyStoredPreferences.toString()})(${JSON.stringify(PREF_KEYS)},${JSON.stringify(PREF_ATTRS)},${JSON.stringify(TEXT_SIZES)})}catch(e){}})()`;
