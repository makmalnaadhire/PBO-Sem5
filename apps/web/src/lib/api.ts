export interface FieldErrors {
  [field: string]: string[];
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
    public readonly fieldErrors: FieldErrors = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  headers?: HeadersInit;
  signal?: AbortSignal;
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "/api";

function readMessage(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) {
    return value;
  }
  if (Array.isArray(value)) {
    const parts = value.filter(
      (part): part is string => typeof part === "string" && part.trim() !== "",
    );
    return parts.length > 0 ? parts.join(" ") : null;
  }
  return null;
}

function readFieldErrors(value: unknown): FieldErrors {
  const result: FieldErrors = {};
  if (typeof value !== "object" || value === null) {
    return result;
  }
  for (const [field, messages] of Object.entries(value)) {
    if (!Array.isArray(messages)) {
      continue;
    }
    const clean = messages.filter(
      (message): message is string => typeof message === "string",
    );
    if (clean.length > 0) {
      result[field] = clean;
    }
  }
  return result;
}

export const SHARED_ERROR_MESSAGES = {
  tooManyRequests: "Terlalu banyak percobaan. Coba lagi sebentar lagi.",
  serverError: "Terjadi gangguan pada server. Coba lagi.",
} as const;

function safeStatusMessage(status: number): string | null {
  if (status === 429) {
    return SHARED_ERROR_MESSAGES.tooManyRequests;
  }
  if (status >= 500) {
    return SHARED_ERROR_MESSAGES.serverError;
  }
  return null;
}

function parseFailure(payload: unknown, status: number) {
  let code = "REQUEST_FAILED";
  let message: string | null = null;
  let fieldErrors: FieldErrors = {};

  if (typeof payload === "object" && payload !== null) {
    if ("code" in payload && typeof payload.code === "string") {
      code = payload.code;
    }
    if ("fieldErrors" in payload && status !== 429 && status < 500) {
      fieldErrors = readFieldErrors(payload.fieldErrors);
    }
  }

  const safeMessage = safeStatusMessage(status);
  if (safeMessage) {
    return { code, message: safeMessage, fieldErrors: {} };
  }

  if (typeof payload === "object" && payload !== null && "message" in payload) {
    message = readMessage(payload.message);
  }

  if (!message) {
    if (status === 413) {
      message = "Berkas terlalu besar.";
    } else {
      message = "Permintaan gagal diproses.";
    }
  }

  return { code, message, fieldErrors };
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  let body: BodyInit | undefined;

  if (options.body instanceof FormData) {
    body = options.body;
  } else if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(options.body);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method: options.method ?? "GET",
    headers,
    body,
    credentials: "include",
    cache: "no-store",
    signal: options.signal,
  });

  let payload: unknown = null;
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    payload = await response.json().catch(() => null);
  }

  if (!response.ok) {
    const failure = parseFailure(payload, response.status);
    throw new ApiError(
      failure.message,
      response.status,
      failure.code,
      failure.fieldErrors,
    );
  }

  return payload as T;
}
