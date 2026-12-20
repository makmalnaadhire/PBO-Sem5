import { cn } from "@/lib/utils";
import type { StatusAkses } from "@/lib/data/fasilitas-contoh";
import { INFO_STATUS } from "@/lib/status";

const WARNA: Record<StatusAkses, string> = {
  aksesibel: "border-status-aksesibel bg-status-aksesibel-bg text-status-aksesibel",
  sebagian: "border-status-sebagian bg-status-sebagian-bg text-status-sebagian",
  tidak: "border-status-tidak bg-status-tidak-bg text-status-tidak",
  belum: "border-status-belum bg-status-belum-bg text-status-belum",
};

/** Ikon berbeda bentuk per status, supaya status tidak hanya dibedakan lewat warna. */
export function StatusIcon({
  status,
  className,
}: {
  status: StatusAkses;
  className?: string;
}) {
  const umum = {
    viewBox: "0 0 16 16",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    focusable: false,
    className: cn("size-4 shrink-0", className),
  };

  switch (status) {
    case "aksesibel":
      // Lingkaran dengan centang
      return (
        <svg {...umum}>
          <circle cx="8" cy="8" r="6.5" />
          <path d="M5 8.2 7.1 10.3 11 6" />
        </svg>
      );
    case "sebagian":
      // Heksagon dengan tanda seru
      return (
        <svg {...umum}>
          <path d="M8 1.5 13.6 4.75v6.5L8 14.5 2.4 11.25v-6.5Z" />
          <path d="M8 5v3.6" />
          <circle cx="8" cy="11" r="0.6" fill="currentColor" stroke="none" />
        </svg>
      );
    case "tidak":
      // Kotak dengan silang
      return (
        <svg {...umum}>
          <rect x="2" y="2" width="12" height="12" rx="1.5" />
          <path d="M5.5 5.5 10.5 10.5M10.5 5.5 5.5 10.5" />
        </svg>
      );
    case "belum":
      // Lingkaran putus-putus
      return (
        <svg {...umum}>
          <circle cx="8" cy="8" r="6.5" strokeDasharray="2.6 2.2" />
        </svg>
      );
  }
}

export function StatusBadge({
  status,
  skor,
  className,
}: {
  status: StatusAkses;
  skor?: number | null;
  className?: string;
}) {
  const { label } = INFO_STATUS[status];
  const teks = typeof skor === "number" ? `${label} · ${skor}/100` : label;

  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-1 text-sm leading-none font-semibold",
        WARNA[status],
        className,
      )}
    >
      <StatusIcon status={status} />
      <span>{teks}</span>
    </span>
  );
}
