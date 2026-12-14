"use client";

import { T } from "@/components/ui-preferences";

export function PrintButton() {
  return <button type="button" onClick={() => window.print()} data-print-hide className="rounded-control bg-brand px-4 py-2 text-sm font-semibold text-on-brand hover:bg-brand-hover"><T id="Cetak / Simpan PDF" en="Print / Save PDF" /></button>;
}
