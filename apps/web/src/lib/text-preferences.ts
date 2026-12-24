export type TextSizePreference = "normal" | "large" | "xlarge";
export type TextSpacingPreference = "normal" | "loose";

export const TEXT_SIZE_STORAGE_KEY = "edutrax-text-size";
export const TEXT_SPACING_STORAGE_KEY = "edutrax-text-spacing";
export const UNDERLINE_LINKS_STORAGE_KEY = "edutrax-underline-links";
export const TEXT_PREFERENCES_CHANGE_EVENT = "edutrax-text-preferences-change";
export const DEFAULT_TEXT_SIZE_PREFERENCE: TextSizePreference = "normal";
export const DEFAULT_TEXT_SPACING_PREFERENCE: TextSpacingPreference = "normal";
export const DEFAULT_UNDERLINE_LINKS = false;

export const TEXT_SIZE_PERCENT: Record<TextSizePreference, string> = {
  normal: "100%",
  large: "115%",
  xlarge: "130%",
};

function isTextSizePreference(value: string | null): value is TextSizePreference {
  return value === "normal" || value === "large" || value === "xlarge";
}

function isTextSpacingPreference(
  value: string | null,
): value is TextSpacingPreference {
  return value === "normal" || value === "loose";
}

export function readStoredTextSizePreference(): TextSizePreference {
  try {
    const stored = window.localStorage.getItem(TEXT_SIZE_STORAGE_KEY);
    return isTextSizePreference(stored)
      ? stored
      : DEFAULT_TEXT_SIZE_PREFERENCE;
  } catch {
    return DEFAULT_TEXT_SIZE_PREFERENCE;
  }
}

export function readStoredTextSpacingPreference(): TextSpacingPreference {
  try {
    const stored = window.localStorage.getItem(TEXT_SPACING_STORAGE_KEY);
    return isTextSpacingPreference(stored)
      ? stored
      : DEFAULT_TEXT_SPACING_PREFERENCE;
  } catch {
    return DEFAULT_TEXT_SPACING_PREFERENCE;
  }
}

export function readStoredUnderlineLinks(): boolean {
  try {
    return window.localStorage.getItem(UNDERLINE_LINKS_STORAGE_KEY) === "on";
  } catch {
    return DEFAULT_UNDERLINE_LINKS;
  }
}

export function applyTextSize(
  preference = readStoredTextSizePreference(),
): TextSizePreference {
  if (typeof document !== "undefined") {
    document.documentElement.style.fontSize = TEXT_SIZE_PERCENT[preference];
    document.documentElement.dataset.textSize = preference;
  }
  return preference;
}

export function applyTextSpacing(
  preference = readStoredTextSpacingPreference(),
): TextSpacingPreference {
  if (typeof document !== "undefined") {
    document.documentElement.dataset.textSpacing = preference;
  }
  return preference;
}

export function applyUnderlineLinks(
  enabled = readStoredUnderlineLinks(),
): boolean {
  if (typeof document !== "undefined") {
    document.documentElement.dataset.underlineLinks = enabled ? "on" : "off";
  }
  return enabled;
}

export function applyTextPreferences(): void {
  applyTextSize();
  applyTextSpacing();
  applyUnderlineLinks();
}

function storePreference(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage can fail in private contexts; the choice still applies in this tab.
  }
}

function notifyChange(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(TEXT_PREFERENCES_CHANGE_EVENT));
  }
}

export function setTextSizePreference(preference: TextSizePreference): void {
  storePreference(TEXT_SIZE_STORAGE_KEY, preference);
  applyTextSize(preference);
  notifyChange();
}

export function setTextSpacingPreference(
  preference: TextSpacingPreference,
): void {
  storePreference(TEXT_SPACING_STORAGE_KEY, preference);
  applyTextSpacing(preference);
  notifyChange();
}

export function setUnderlineLinks(enabled: boolean): void {
  storePreference(UNDERLINE_LINKS_STORAGE_KEY, enabled ? "on" : "off");
  applyUnderlineLinks(enabled);
  notifyChange();
}

export function subscribeTextPreferences(listener: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const keys = new Set([
    TEXT_SIZE_STORAGE_KEY,
    TEXT_SPACING_STORAGE_KEY,
    UNDERLINE_LINKS_STORAGE_KEY,
  ]);

  function onStorage(event: StorageEvent) {
    if (event.key === null || keys.has(event.key)) {
      applyTextPreferences();
      listener();
    }
  }

  function onCustomChange() {
    listener();
  }

  window.addEventListener("storage", onStorage);
  window.addEventListener(TEXT_PREFERENCES_CHANGE_EVENT, onCustomChange);

  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(TEXT_PREFERENCES_CHANGE_EVENT, onCustomChange);
  };
}

export function resetTextPreferences(): void {
  setTextSizePreference(DEFAULT_TEXT_SIZE_PREFERENCE);
  setTextSpacingPreference(DEFAULT_TEXT_SPACING_PREFERENCE);
  setUnderlineLinks(DEFAULT_UNDERLINE_LINKS);
}
