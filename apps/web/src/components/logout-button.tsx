"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ApiError, apiRequest } from "@/lib/api";

export function LogoutButton({
  onPaint = false,
  fullWidth = false,
  beforeLogout,
  onLogoutError,
}: {
  onPaint?: boolean;
  fullWidth?: boolean;
  beforeLogout?: () => boolean | Promise<boolean>;
  onLogoutError?: () => void;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadingRef = useRef(false);

  async function handleLogout() {
    if (loadingRef.current) {
      return;
    }
    if (beforeLogout) {
      let allowed = false;
      try {
        allowed = await beforeLogout();
      } catch {
        allowed = false;
      }
      if (!allowed) {
        return;
      }
    }
    if (loadingRef.current) {
      return;
    }
    loadingRef.current = true;
    setLoading(true);
    setError(null);
    try {
      await apiRequest<{ ok: true }>("/auth/logout", { method: "POST" });
      router.replace("/masuk?keluar=1");
    } catch (caught: unknown) {
      onLogoutError?.();
      const message =
        caught instanceof ApiError && caught.message.trim()
          ? caught.message
          : "Gagal mengakhiri sesi. Periksa koneksi lalu coba lagi.";
      setError(message);
      setLoading(false);
      loadingRef.current = false;
    }
  }

  return (
    <div className={fullWidth ? "w-full" : undefined}>
      <button
        type="button"
        className={
          onPaint
            ? `on-paint-control${fullWidth ? " w-full" : ""}`
            : "btn-secondary btn-small"
        }
        onClick={handleLogout}
        disabled={loading}
      >
        {loading ? "Mengakhiri sesi..." : "Keluar"}
      </button>
      {error && (
        <p
          className={`alert alert-error mt-2 ${onPaint ? "text-sm" : ""}`}
          role="alert"
        >
          {error}
        </p>
      )}
    </div>
  );
}
