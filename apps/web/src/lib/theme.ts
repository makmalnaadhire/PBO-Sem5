import { currentEffectiveMotion } from "./motion";

export type ThemePreference = "light" | "dark" | "system";
export type EffectiveTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "edutrax-theme";
export const THEME_CHANGE_EVENT = "edutrax-theme-change";
export const DEFAULT_THEME_PREFERENCE: ThemePreference = "system";
const DARK_SCHEME_QUERY = "(prefers-color-scheme: dark)";

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => unknown;
};

export interface ThemeSelectionOptions {
  origin?: { x: number; y: number };
  animate?: boolean;
}

function isThemePreference(value: string | null): value is ThemePreference {
  return value === "light" || value === "dark" || value === "system";
}

export function readStoredThemePreference(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(stored) ? stored : DEFAULT_THEME_PREFERENCE;
  } catch {
    return DEFAULT_THEME_PREFERENCE;
  }
}

export function prefersDarkTheme(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  try {
    return window.matchMedia(DARK_SCHEME_QUERY).matches;
  } catch {
    return false;
  }
}

export function resolveEffectiveTheme(
  preference: ThemePreference,
  prefersDark: boolean,
): EffectiveTheme {
  if (preference === "system") {
    return prefersDark ? "dark" : "light";
  }
  return preference;
}

export function applyTheme(
  preference = readStoredThemePreference(),
): EffectiveTheme {
  const effective = resolveEffectiveTheme(preference, prefersDarkTheme());
  if (typeof document !== "undefined") {
    const root = document.documentElement;
    root.dataset.theme = effective;
    root.dataset.themePreference = preference;
    root.style.colorScheme = effective;
  }
  return effective;
}

export function storeThemePreference(preference: ThemePreference): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Storage can fail in private contexts; the choice still applies in this tab.
  }
}

export function currentEffectiveTheme(): EffectiveTheme {
  if (typeof document !== "undefined") {
    const attribute = document.documentElement.dataset.theme;
    if (attribute === "light" || attribute === "dark") {
      return attribute;
    }
  }
  return resolveEffectiveTheme(
    readStoredThemePreference(),
    prefersDarkTheme(),
  );
}

export function setThemePreference(
  preference: ThemePreference,
  options: ThemeSelectionOptions = {},
): void {
  if (typeof window === "undefined") {
    return;
  }
  const currentEffective = currentEffectiveTheme();
  const nextEffective = resolveEffectiveTheme(preference, prefersDarkTheme());
  const commit = () => {
    storeThemePreference(preference);
    applyTheme(preference);
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  };

  if (options.animate !== false && options.origin && nextEffective !== currentEffective) {
    const doc = document as ViewTransitionDocument;
    if (
      currentEffectiveMotion() === "full" &&
      typeof doc.startViewTransition === "function"
    ) {
      const { x, y } = options.origin;
      const radius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );
      const root = document.documentElement;
      root.style.setProperty("--theme-origin-x", `${x}px`);
      root.style.setProperty("--theme-origin-y", `${y}px`);
      root.style.setProperty("--theme-wipe-radius", `${radius}px`);
      doc.startViewTransition(commit);
      return;
    }
  }
  commit();
}

export function subscribeTheme(listener: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  function onStorage(event: StorageEvent) {
    if (event.key === null || event.key === THEME_STORAGE_KEY) {
      applyTheme();
      listener();
    }
  }

  function onCustomChange() {
    listener();
  }

  function onMediaChange() {
    if (readStoredThemePreference() === "system") {
      applyTheme();
      listener();
    }
  }

  window.addEventListener("storage", onStorage);
  window.addEventListener(THEME_CHANGE_EVENT, onCustomChange);

  let media: MediaQueryList | null = null;
  try {
    media = window.matchMedia(DARK_SCHEME_QUERY);
  } catch {
    media = null;
  }
  if (media) {
    media.addEventListener("change", onMediaChange);
  }

  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(THEME_CHANGE_EVENT, onCustomChange);
    if (media) {
      media.removeEventListener("change", onMediaChange);
    }
  };
}

export function resetThemePreference(): void {
  setThemePreference(DEFAULT_THEME_PREFERENCE, { animate: false });
}
