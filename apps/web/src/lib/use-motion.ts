"use client";

import { useSyncExternalStore } from "react";
import {
  currentEffectiveMotion,
  readStoredMotionPreference,
  setMotionPreference,
  subscribeMotion,
  type EffectiveMotion,
  type MotionPreference,
} from "./motion";

export function useMotion() {
  const preference = useSyncExternalStore(
    subscribeMotion,
    readStoredMotionPreference,
    () => "system" as MotionPreference,
  );
  const effective = useSyncExternalStore(
    subscribeMotion,
    currentEffectiveMotion,
    () => "reduced" as EffectiveMotion,
  );

  return {
    preference,
    effective,
    motionEnabled: effective === "full",
    setPreference: setMotionPreference,
  };
}
