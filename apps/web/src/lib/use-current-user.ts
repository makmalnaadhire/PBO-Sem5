"use client";

import { useEffect, useState } from "react";
import { apiRequest, ApiError } from "./api";
import type { AuthUser } from "./types";

export interface CurrentSession {
  status: "loading" | "guest" | "authenticated";
  user: AuthUser | null;
}

export function useCurrentUser(): CurrentSession {
  const [session, setSession] = useState<CurrentSession>({
    status: "loading",
    user: null,
  });

  useEffect(() => {
    let cancelled = false;

    apiRequest<{ user: AuthUser }>("/auth/me")
      .then((data) => {
        if (cancelled) {
          return;
        }
        setSession({ status: "authenticated", user: data.user });
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        if (error instanceof ApiError && error.status === 401) {
          setSession({ status: "guest", user: null });
          return;
        }
        setSession({ status: "guest", user: null });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return session;
}
