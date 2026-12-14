import Link from "next/link";
import { Icon } from "./icons";
import { T } from "./ui-preferences";

const base = "inline-flex min-h-11 items-center gap-1.5 rounded-control px-4 text-base font-semibold";

/** Tombol ekspor audit terbit. Hanya gaya: rute CSV dan halaman cetak tetap sama. */
export function ExportLinks({ auditId, name, csvOnly = false }: { auditId: number; name?: string; csvOnly?: boolean }) {
  return (
    <>
      <Link href={`/dashboard/auditor/audits/${auditId}/export/csv`} className={`${base} border border-outline bg-surface text-text hover:bg-brand-soft`}>
        <Icon name="download" className="size-5" />
        <T id="Unduh CSV" en="Download CSV" />
        {name && <span className="sr-only"> {name}</span>}
      </Link>
      {!csvOnly && (
        <Link href={`/dashboard/auditor/audits/${auditId}/print`} className={`${base} bg-brand text-on-brand hover:bg-brand-hover`}>
          <Icon name="editDocument" className="size-5" />
          <T id="Buka Laporan PDF / Cetak" en="Open PDF / Print Report" />
          {name && <span className="sr-only"> {name}</span>}
        </Link>
      )}
    </>
  );
}
