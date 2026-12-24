"use client";

import { useEffect } from "react";
import { applyMotion, subscribeMotion } from "@/lib/motion";
import {
  applyTextPreferences,
  subscribeTextPreferences,
} from "@/lib/text-preferences";
import { applyTheme, subscribeTheme } from "@/lib/theme";

export function MotionSync() {
  useEffect(() => {
    applyMotion();
    applyTheme();
    applyTextPreferences();
    const unsubscribeMotion = subscribeMotion(() => {});
    const unsubscribeTheme = subscribeTheme(() => {});
    const unsubscribeText = subscribeTextPreferences(() => {});
    return () => {
      unsubscribeMotion();
      unsubscribeTheme();
      unsubscribeText();
    };
  }, []);

  return null;
}
