export type MotionPreference = "system" | "reduced" | "full";
export type EffectiveMotion = "full" | "reduced";

export const MOTION_STORAGE_KEY = "edutrax-motion";
export const MOTION_CHANGE_EVENT = "edutrax-motion-change";
export const DEFAULT_MOTION_PREFERENCE: MotionPreference = "system";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function isMotionPreference(value: string | null): value is MotionPreference {
  return value === "system" || value === "reduced" || value === "full";
}

export function readStoredMotionPreference(): MotionPreference {
  try {
    const stored = window.localStorage.getItem(MOTION_STORAGE_KEY);
    return isMotionPreference(stored) ? stored : DEFAULT_MOTION_PREFERENCE;
  } catch {
    return DEFAULT_MOTION_PREFERENCE;
  }
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  try {
    return window.matchMedia(REDUCED_MOTION_QUERY).matches;
  } catch {
    return false;
  }
}

export function resolveEffectiveMotion(
  preference: MotionPreference,
  reduced: boolean,
): EffectiveMotion {
  if (preference === "system") {
    return reduced ? "reduced" : "full";
  }
  return preference === "full" ? "full" : "reduced";
}

export function applyMotion(
  preference = readStoredMotionPreference(),
): EffectiveMotion {
  const effective = resolveEffectiveMotion(
    preference,
    prefersReducedMotion(),
  );
  if (typeof document !== "undefined") {
    document.documentElement.dataset.motion = effective;
    document.documentElement.dataset.motionPreference = preference;
  }
  return effective;
}

export function storeMotionPreference(preference: MotionPreference): void {
  try {
    window.localStorage.setItem(MOTION_STORAGE_KEY, preference);
  } catch {
    // Storage can fail in private contexts; the choice still applies in this tab.
  }
}

export function setMotionPreference(preference: MotionPreference): void {
  storeMotionPreference(preference);
  applyMotion(preference);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(MOTION_CHANGE_EVENT));
  }
}

export function currentEffectiveMotion(): EffectiveMotion {
  if (typeof document !== "undefined") {
    const attribute = document.documentElement.dataset.motion;
    if (attribute === "full" || attribute === "reduced") {
      return attribute;
    }
  }
  return resolveEffectiveMotion(
    readStoredMotionPreference(),
    prefersReducedMotion(),
  );
}

export function resetMotionPreference(): void {
  setMotionPreference(DEFAULT_MOTION_PREFERENCE);
}

export function subscribeMotion(listener: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  function onStorage(event: StorageEvent) {
    if (event.key === null || event.key === MOTION_STORAGE_KEY) {
      applyMotion();
      listener();
    }
  }

  function onCustomChange() {
    listener();
  }

  function onMediaChange() {
    applyMotion();
    listener();
  }

  window.addEventListener("storage", onStorage);
  window.addEventListener(MOTION_CHANGE_EVENT, onCustomChange);

  let media: MediaQueryList | null = null;
  try {
    media = window.matchMedia(REDUCED_MOTION_QUERY);
  } catch {
    media = null;
  }

  if (media) {
    media.addEventListener("change", onMediaChange);
  }

  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(MOTION_CHANGE_EVENT, onCustomChange);
    if (media) {
      media.removeEventListener("change", onMediaChange);
    }
  };
}
