import { StatusIcon } from "@/components/status-badge";
import { INFO_STATUS, URUTAN_STATUS } from "@/lib/status";
import { cn } from "@/lib/utils";
import type { StatusAkses } from "@/lib/data/fasilitas-contoh";

const WARNA_IKON: Record<StatusAkses, string> = {
  aksesibel: "text-status-aksesibel",
  sebagian: "text-status-sebagian",
  tidak: "text-status-tidak",
  belum: "text-status-belum",
};

export function StatusLegend({ className }: { className?: string }) {
  return (
    <section
      aria-labelledby="judul-legenda"
      className={cn("rounded-xl border border-border bg-card p-4", className)}
    >
      <h2 id="judul-legenda" className="text-lg font-bold">
        Keterangan status
      </h2>
      <dl className="mt-3 grid gap-3">
        {URUTAN_STATUS.map((status) => (
          <div key={status} className="flex items-start gap-3">
            <StatusIcon
              status={status}
              className={cn("mt-0.5 size-5", WARNA_IKON[status])}
            />
            <div>
              <dt className="font-semibold">{INFO_STATUS[status].label}</dt>
              <dd className="text-muted-foreground">
                {INFO_STATUS[status].ambang}
              </dd>
            </div>
          </div>
        ))}
      </dl>
    </section>
  );
}
