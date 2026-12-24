"use client";

import { useRef, useState } from "react";
import { ProgressContent } from "./progress-button";

export function ExportButton({
  href,
  label,
  busyLabel,
  className = "btn-secondary",
}: {
  href: string;
  label: string;
  busyLabel: string;
  className?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busyRef = useRef(false);

  async function handleDownload() {
    if (busyRef.current) {
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(href, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error("export failed");
      }
      const blob = await response.blob();
      const disposition = response.headers.get("content-disposition") ?? "";
      const match = /filename="?([^";]+)"?/i.exec(disposition);
      const fallback = href.includes("format=pdf")
        ? "hasil-audit.pdf"
        : "hasil-audit.csv";
      const filename = match?.[1] ?? fallback;
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = filename;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
    } catch {
      setError("Unduhan gagal disiapkan. Periksa koneksi lalu coba lagi.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return (
    <span className="export-control">
      <button
        type="button"
        className={`${className} btn-progress`}
        onClick={handleDownload}
        disabled={busy}
        aria-busy={busy}
      >
        <ProgressContent
          idleLabel={label}
          busyLabel={busyLabel}
          busy={busy}
        />
      </button>
      {error && (
        <span role="alert" className="field-error">
          {error}
        </span>
      )}
    </span>
  );
}
