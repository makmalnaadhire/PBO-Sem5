"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ApiError, apiRequest } from "@/lib/api";
import { decideAccess, type AccessRule } from "@/lib/session";
import type { SessionResponse } from "@/lib/types";

interface SessionGateProps {
  allow: AccessRule;
  children: (session: SessionResponse) => ReactNode;
}

export function SessionGate({ allow, children }: SessionGateProps) {
  const pathname = usePathname();
  const [session, setSession] = useState<SessionResponse | null>(null);
  const [state, setState] = useState<
    "loading" | "error" | "ready" | "redirecting"
  >("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    apiRequest<SessionResponse>("/auth/me")
      .then((data) => {
        if (cancelled) {
          return;
        }
        const decision = decideAccess(data.user, allow);
        if (decision.kind === "redirect") {
          setState("redirecting");
          window.location.replace(decision.to);
          return;
        }
        setSession(data);
        setState("ready");
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        if (error instanceof ApiError && error.status === 401) {
          setState("redirecting");
          window.location.replace(
            `/masuk?next=${encodeURIComponent(`${pathname}${window.location.search}`)}`,
          );
          return;
        }
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : "Sesi gagal diperiksa. Periksa koneksi lalu coba lagi.",
        );
        setState("error");
      });

    return () => {
      cancelled = true;
    };
  }, [allow, pathname, attempt]);

  if (state === "loading" || state === "redirecting") {
    return (
      <p role="status" className="text-muted">
        Memeriksa sesi akun...
      </p>
    );
  }

  if (state === "error") {
    return (
      <div className="space-y-4">
        <p className="alert alert-error" role="alert">
          {errorMessage}
        </p>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            setErrorMessage("");
            setState("loading");
            setAttempt((value) => value + 1);
          }}
        >
          Coba lagi
        </button>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  return <>{children(session)}</>;
}
