import type { ReactNode } from "react";
import { StatusBadge } from "./compliance";
import { EvidenceImage } from "./evidence-image";

/**
 * Kartu laporan publik yang sama untuk halaman detail gedung dan /my-reports.
 * `meta` berisi tanggal/zona/lokasi, `children` berisi detail tambahan, `actions` di kaki kartu.
 */
export function ReportCard({
  id,
  title,
  titleLevel = "h3",
  status,
  meta,
  description,
  photo,
  children,
  actions,
}: {
  id?: string;
  title: string;
  titleLevel?: "h2" | "h3";
  status: string;
  meta: ReactNode;
  description: string;
  photo: string;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  const Heading = titleLevel;
  return (
    <li id={id} className="scroll-mt-4 overflow-hidden rounded-card border border-border bg-surface shadow-card">
      <div className="grid gap-5 p-card sm:grid-cols-[1fr_12rem]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <StatusBadge kind="laporan" status={status} />
            <p className="text-base text-text-muted">{meta}</p>
          </div>
          <Heading className="mt-2 text-xl leading-snug font-bold">{title}</Heading>
          <p className="mt-2 text-base text-text">{description}</p>
          {children}
        </div>
        <div className="relative aspect-[3/2] overflow-hidden rounded-control border border-border bg-surface-muted sm:order-none">
          <EvidenceImage
            src={photo}
            alt={{ id: `Foto bukti: ${title}`, en: `Evidence photo: ${title}` }}
            width={360}
            height={240}
            className="h-full w-full object-cover"
          />
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3 border-t border-border bg-surface-muted px-card py-3">{actions}</div>}
    </li>
  );
}
