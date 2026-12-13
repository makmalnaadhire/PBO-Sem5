"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toggleSavedInstitution } from "@/app/actions/interactions";
import { useUiPreferences } from "./ui-preferences";

export function SavedInstitutionButton({ institutionId, initialSaved }: { institutionId: number; initialSaved: boolean }) {
  const { language } = useUiPreferences();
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
      <button type="button" onClick={toggle} disabled={pending} aria-pressed={saved} className="inline-flex items-center justify-center rounded border border-blue-800 px-3 py-1.5 text-sm font-semibold text-blue-800 hover:bg-blue-50 disabled:opacity-60">
        {pending ? (language === "en" ? "Updating..." : "Memperbarui...") : saved ? (language === "en" ? "Remove from Saved" : "Hapus dari Tersimpan") : (language === "en" ? "Save Building" : "Simpan Gedung")}
      </button>
      {error && <span role="alert" className="mt-1 text-xs text-red-800">{language === "en" ? "Could not update saved buildings. Please try again." : error}</span>}
    </span>
  );
}
