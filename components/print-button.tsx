"use client";

import { T } from "@/components/ui-preferences";

export function PrintButton() {
  return <button type="button" onClick={() => window.print()} data-print-hide className="rounded bg-blue-800 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900"><T id="Cetak / Simpan PDF" en="Print / Save PDF" /></button>;
}
