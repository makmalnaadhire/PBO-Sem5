"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toggleReportConfirmation } from "@/app/actions/interactions";
import { Msg, T } from "./ui-preferences";

export function ConfirmationButton({
  reportId,
  initialConfirmed,
  initialCount,
}: {
  reportId: number;
  initialConfirmed: boolean;
  initialCount: number;
}) {
  const router = useRouter();
  const [confirmed, setConfirmed] = useState(initialConfirmed);
  const [count, setCount] = useState(initialCount);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function toggle() {
    setError("");
    const previousConfirmed = confirmed;
    const previousCount = count;
    setConfirmed(!previousConfirmed);
    setCount(Math.max(0, previousCount + (previousConfirmed ? -1 : 1)));
    startTransition(async () => {
      try {
        const result = await toggleReportConfirmation(reportId);
        setConfirmed(result.confirmed);
        setCount(result.count);
        router.refresh();
      } catch {
        setConfirmed(previousConfirmed);
        setCount(previousCount);
        setError("Konfirmasi gagal diperbarui. Silakan coba lagi.");
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" onClick={toggle} disabled={pending} aria-pressed={confirmed} className="inline-flex items-center justify-center rounded border border-blue-800 px-3 py-1.5 text-sm font-semibold text-blue-800 hover:bg-blue-50 disabled:opacity-60">
        {pending ? <T id="Memperbarui..." en="Updating..." /> : confirmed ? <T id="Batalkan Konfirmasi" en="Cancel Confirmation" /> : <T id="Konfirmasi / Saya Juga Mengalami" en="Confirm / I Experienced This Too" />}
      </button>
      <p className="text-sm font-semibold" aria-live="polite">{count} <T id="konfirmasi" en="confirmations" /></p>
      {error && <p role="alert" className="w-full text-sm text-red-800"><Msg text={error} /></p>}
    </div>
  );
}
