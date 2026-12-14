import Link from "next/link";
import { FACILITIES } from "@/lib/facilities";
import type { DirectoryItem } from "@/lib/institutions";
import { formatScore, TYPE_LABEL } from "@/lib/labels";
import { ComplianceBadge, ScoreBar, StatusIcon } from "./compliance";
import { InteractionButton } from "./interaction-button";
import { SavedInstitutionButton } from "./saved-institution-button";
import type { Viewer } from "./interaction-button";
import { TYPE_LABEL_EN } from "@/lib/labels";
import { LocalizedDate, LocalizedText, T } from "./ui-preferences";

export function InstitutionCard({ item, viewer }: { item: DirectoryItem; viewer: Viewer }) {
  const facilityLabels = FACILITIES.filter((f) => item.fasilitas.includes(f.key));

  return (
    <li className="flex flex-col rounded-card border border-border bg-surface p-card shadow-card transition-shadow hover:shadow-raised">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-text-muted"><T id={TYPE_LABEL[item.jenis]} en={TYPE_LABEL_EN[item.jenis]} /></p>
          <h3 className="text-xl font-bold leading-snug">
            <Link href={`/institutions/${item.id}`} className="inline-flex min-h-11 min-w-11 items-center rounded-control underline-offset-4 hover:underline">
              {item.nama}
            </Link>
          </h3>
          <p className="text-sm text-text-muted"><LocalizedText text={item.wilayah} /></p>
        </div>
        <ComplianceBadge status={item.status} audited={item.audited} />
      </div>

      <div className="mt-4 mb-4">
        {item.audited ? (
          <>
            <div className="mb-2 flex items-baseline justify-between">
              <span className="text-sm text-text-muted"><T id="Skor kepatuhan" en="Compliance score" /></span>
              <span className="text-2xl font-extrabold">
                {formatScore(item.skor)}
                <span className="text-sm font-semibold text-text-muted">/100</span>
              </span>
            </div>
            <ScoreBar score={item.skor} label={{ id: `Skor kepatuhan ${item.nama}`, en: `Compliance score ${item.nama}` }} />
            <p className="mt-1 text-xs text-text-muted"><T id="Audit terakhir:" en="Last audit:" /> <LocalizedDate date={item.auditTerakhir} /></p>
          </>
        ) : (
          <p className="flex items-center gap-2 rounded-control border border-dashed border-border-strong bg-surface-muted px-3 py-2.5 text-sm text-text-muted"><StatusIcon status="belum" /><T id="Belum ada audit resmi." en="No official audit yet." /></p>
        )}
      </div>

      {facilityLabels.length > 0 && (
        <>
          <span id={`fasilitas-${item.id}`} className="sr-only"><T id="Fasilitas yang memenuhi standar" en="Facilities meeting standards" /></span>
          <ul className="mt-3 mb-4 flex flex-wrap gap-1.5" aria-labelledby={`fasilitas-${item.id}`}>
            {facilityLabels.map((f) => (
              <li key={f.key} className="rounded-pill border border-border bg-surface-muted px-2.5 py-1 text-xs font-medium text-text">
                <T id={f.label} en={f.labelEn} />
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-auto flex flex-wrap items-start gap-2 border-t border-border pt-4">
      <Link
        href={`/institutions/${item.id}`}
        className="inline-flex min-h-11 items-center rounded-control bg-brand px-4 text-sm font-semibold text-on-brand hover:bg-brand-hover"
      >
        <T id="Lihat detail" en="View details" /><span className="sr-only"> {item.nama}</span>
      </Link>
      <div>
        {viewer?.role === "public_user" ? (
          <SavedInstitutionButton institutionId={item.id} initialSaved={item.saved} />
        ) : (
          <InteractionButton viewer={viewer} callbackUrl={`/institutions/${item.id}`}>
            <T id="Simpan Gedung" en="Save Building" />
          </InteractionButton>
        )}
      </div>
      </div>
    </li>
  );
}
