"use client";

import { Icon } from "@/components/icons";
import { T } from "@/components/ui-preferences";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} data-print-hide className="inline-flex min-h-11 items-center gap-1.5 rounded-control bg-brand px-4 text-base font-semibold text-on-brand hover:bg-brand-hover">
      <Icon name="download" className="size-5" />
      <T id="Cetak / Simpan PDF" en="Print / Save PDF" />
    </button>
  );
}
