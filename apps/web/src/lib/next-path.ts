const MAX_NEXT_PATH_LENGTH = 500;

function hasControlCharacter(value: string): boolean {
  for (const character of value) {
    const code = character.charCodeAt(0);
    if (code <= 0x1f || code === 0x7f) {
      return true;
    }
  }
  return false;
}

export function sanitizeNextPath(value: string | null | undefined): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const candidate = value.trim();
  if (
    !candidate ||
    candidate.length > MAX_NEXT_PATH_LENGTH ||
    !candidate.startsWith("/") ||
    candidate.startsWith("//") ||
    candidate.includes("\\") ||
    hasControlCharacter(candidate)
  ) {
    return null;
  }

  let decoded: string;
  try {
    decoded = decodeURIComponent(candidate);
  } catch {
    return null;
  }

  if (
    !decoded.startsWith("/") ||
    decoded.startsWith("//") ||
    decoded.includes("\\") ||
    hasControlCharacter(decoded)
  ) {
    return null;
  }

  return candidate;
}

export function withNextPath(path: string, next?: string | null): string {
  const safeNext = sanitizeNextPath(next);
  if (!safeNext) {
    return path;
  }
  return `${path}?next=${encodeURIComponent(safeNext)}`;
}
