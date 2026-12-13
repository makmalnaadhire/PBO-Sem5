"use client";

export function PrintButton() {
  return <button type="button" onClick={() => window.print()} data-print-hide className="rounded bg-blue-800 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900">Cetak / Simpan PDF</button>;
}
