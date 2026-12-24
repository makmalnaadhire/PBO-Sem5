"use client";

import { useSyncExternalStore } from "react";
import {
  readStoredTextSizePreference,
  readStoredTextSpacingPreference,
  readStoredUnderlineLinks,
  setTextSizePreference,
  setTextSpacingPreference,
  setUnderlineLinks,
  subscribeTextPreferences,
  type TextSizePreference,
  type TextSpacingPreference,
} from "./text-preferences";

export function useTextPreferences() {
  const textSize = useSyncExternalStore(
    subscribeTextPreferences,
    readStoredTextSizePreference,
    () => "normal" as TextSizePreference,
  );
  const textSpacing = useSyncExternalStore(
    subscribeTextPreferences,
    readStoredTextSpacingPreference,
    () => "normal" as TextSpacingPreference,
  );
  const underlineLinks = useSyncExternalStore(
    subscribeTextPreferences,
    readStoredUnderlineLinks,
    () => false,
  );

  return {
    textSize,
    textSpacing,
    underlineLinks,
    setTextSize: setTextSizePreference,
    setTextSpacing: setTextSpacingPreference,
    setUnderlineLinks,
  };
}
