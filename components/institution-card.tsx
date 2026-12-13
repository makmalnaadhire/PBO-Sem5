import Link from "next/link";
import { FACILITIES } from "@/lib/facilities";
import type { DirectoryItem } from "@/lib/institutions";
import { formatScore, TYPE_LABEL } from "@/lib/labels";
import { ComplianceBadge, ScoreBar } from "./compliance";
import { InteractionButton } from "./interaction-button";
import { SavedInstitutionButton } from "./saved-institution-button";
import type { Viewer } from "./interaction-button";
import { TYPE_LABEL_EN } from "@/lib/labels";
import { LocalizedDate, LocalizedText, T } from "./ui-preferences";

export function InstitutionCard({ item, viewer }: { item: DirectoryItem; viewer: Viewer }) {
  const facilityLabels = FACILITIES.filter((f) => item.fasilitas.includes(f.key));

  return (
    <li className="flex flex-col rounded-lg border border-gray-300 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-600"><T id={TYPE_LABEL[item.jenis]} en={TYPE_LABEL_EN[item.jenis]} /></p>
          <h3 className="mt-0.5 text-lg font-bold leading-snug">
            <Link href={`/institutions/${item.id}`} className="hover:underline">
              {item.nama}
            </Link>
          </h3>
          <p className="text-sm text-gray-700"><LocalizedText text={item.wilayah} /></p>
        </div>
        <ComplianceBadge status={item.status} audited={item.audited} />
      </div>

      <div className="mt-4">
        {item.audited ? (
          <>
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-gray-700"><T id="Skor kepatuhan" en="Compliance score" /></span>
              <span className="text-2xl font-extrabold">
                {formatScore(item.skor)}
                <span className="text-sm font-semibold text-gray-600">/100</span>
              </span>
            </div>
            <ScoreBar score={item.skor} label={{ id: `Skor kepatuhan ${item.nama}`, en: `Compliance score ${item.nama}` }} />
            <p className="mt-1 text-xs text-gray-600"><T id="Audit terakhir:" en="Last audit:" /> <LocalizedDate date={item.auditTerakhir} /></p>
          </>
        ) : (
          <p className="rounded bg-gray-100 px-3 py-2 text-sm text-gray-700"><T id="Belum ada audit resmi." en="No official audit yet." /></p>
        )}
      </div>

      {facilityLabels.length > 0 && (
        <>
          <span id={`fasilitas-${item.id}`} className="sr-only"><T id="Fasilitas yang memenuhi standar" en="Facilities meeting standards" /></span>
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-labelledby={`fasilitas-${item.id}`}>
            {facilityLabels.map((f) => (
              <li key={f.key} className="rounded border border-gray-400 px-2 py-0.5 text-xs text-gray-800">
                <T id={f.label} en={f.labelEn} />
              </li>
            ))}
          </ul>
        </>
      )}

      <Link
        href={`/institutions/${item.id}`}
        className="mt-4 inline-block self-start rounded border border-blue-800 px-3 py-1.5 text-sm font-semibold text-blue-800 hover:bg-blue-50"
      >
        <T id="Lihat detail" en="View details" /><span className="sr-only"> {item.nama}</span>
      </Link>
      <div className="mt-2 self-start">
        {viewer?.role === "public_user" ? (
          <SavedInstitutionButton institutionId={item.id} initialSaved={item.saved} />
        ) : (
          <InteractionButton viewer={viewer} callbackUrl={`/institutions/${item.id}`}>
            <T id="Simpan Gedung" en="Save Building" />
          </InteractionButton>
        )}
      </div>
    </li>
  );
}
