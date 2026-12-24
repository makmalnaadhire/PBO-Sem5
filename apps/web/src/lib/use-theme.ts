"use client";

import { useSyncExternalStore } from "react";
import {
  currentEffectiveTheme,
  readStoredThemePreference,
  setThemePreference,
  subscribeTheme,
  type EffectiveTheme,
  type ThemePreference,
  type ThemeSelectionOptions,
} from "./theme";

export function useTheme() {
  const preference = useSyncExternalStore(
    subscribeTheme,
    readStoredThemePreference,
    () => "system" as ThemePreference,
  );
  const effective = useSyncExternalStore(
    subscribeTheme,
    currentEffectiveTheme,
    () => "light" as EffectiveTheme,
  );

  return {
    preference,
    effective,
    setPreference: (
      nextPreference: ThemePreference,
      options?: ThemeSelectionOptions,
    ) => setThemePreference(nextPreference, options),
  };
}
