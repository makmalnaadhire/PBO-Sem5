"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toggleSavedInstitution } from "@/app/actions/interactions";
import { Icon } from "./icons";
import { Msg, T } from "./ui-preferences";

export function SavedInstitutionButton({ institutionId, initialSaved }: { institutionId: number; initialSaved: boolean }) {
  const router = useRouter();
  const [saved, setSaved] = useState(initialSaved);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function toggle() {
    setError("");
    startTransition(async () => {
      try {
        const result = await toggleSavedInstitution(institutionId);
        setSaved(result.saved);
        router.refresh();
      } catch {
        setError("Simpanan gagal diperbarui. Silakan coba lagi.");
      }
    });
  }

  return (
    <span className="inline-flex flex-col items-start">
      <button type="button" onClick={toggle} disabled={pending} aria-pressed={saved} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-control border border-brand-ink px-4 text-base font-semibold text-brand-ink hover:bg-brand-soft aria-pressed:bg-brand-soft disabled:opacity-60">
        <Icon name={saved ? "bookmarkFilled" : "bookmark"} className="size-5" />
        {pending ? <T id="Memperbarui..." en="Updating..." /> : saved ? <T id="Hapus dari Tersimpan" en="Remove from Saved" /> : <T id="Simpan Gedung" en="Save Building" />}
      </button>
      {error && <span role="alert" className="mt-1 text-base text-danger"><Msg text={error} /></span>}
    </span>
  );
}
