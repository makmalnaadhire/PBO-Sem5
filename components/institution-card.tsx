import Link from "next/link";
import { FACILITIES, type FacilityKey } from "@/lib/facilities";
import type { DirectoryItem } from "@/lib/institutions";
import { formatScore, TYPE_LABEL, TYPE_LABEL_EN } from "@/lib/labels";
import { ScoreBar, StatusBadge } from "./compliance";
import { Icon, type IconName } from "./icons";
import { InteractionButton } from "./interaction-button";
import { SavedInstitutionButton } from "./saved-institution-button";
import type { Viewer } from "./interaction-button";
import { LocalizedDate, LocalizedText, T } from "./ui-preferences";

// Piktogram per fasilitas (Material Symbols). Penanda braille memakai touch_app
// karena Material Symbols tidak punya ikon braille.
const FACILITY_ICON: Record<FacilityKey, IconName> = {
  ramp: "accessible",
  lift: "elevator",
  toilet: "wc",
  guiding: "blind",
  parkir: "parking",
  braille: "touchApp",
};

export function InstitutionCard({ item, viewer }: { item: DirectoryItem; viewer: Viewer }) {
  const titleId = `gedung-${item.id}`;

  return (
    <li className="flex flex-col overflow-hidden rounded-card border border-border bg-surface shadow-card transition-shadow hover:shadow-raised">
      {/* Header kartu bergaya papan petunjuk: kode gedung (dari data) di atas hijau tua. */}
      <div className="flex items-center justify-between gap-3 border-b-4 border-accent bg-brand-strong px-card py-4 text-on-brand">
        <h3 id={titleId} className="min-w-0">
          <Link
            href={`/institutions/${item.id}`}
            className="inline-flex min-h-11 min-w-11 items-center rounded-control bg-accent-fill px-3 font-display text-2xl font-extrabold tracking-wide text-on-accent underline-offset-4 hover:underline"
          >
            {item.nama}
          </Link>
        </h3>
        <p className="text-right text-base leading-tight font-semibold">
          <T id={TYPE_LABEL[item.jenis]} en={TYPE_LABEL_EN[item.jenis]} />
        </p>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-card">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <p className="min-w-0 text-base text-text-muted"><LocalizedText text={item.wilayah} /></p>
          <StatusBadge kind="gedung" status={item.audited ? item.status : "belum"} />
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-base font-semibold text-text-muted"><T id="Skor kepatuhan" en="Compliance score" /></span>
            {item.audited ? (
              <span className="text-4xl font-extrabold tabular-nums text-brand-ink">
                {formatScore(item.skor)}
                <span className="text-base font-semibold text-text-muted">/100</span>
              </span>
            ) : (
              <span className="text-4xl font-extrabold text-text-muted">
                <span aria-hidden="true">—</span>
                <span className="sr-only"><T id="Belum ada skor" en="No score yet" /></span>
              </span>
            )}
          </div>
          {item.audited && (
            <>
              <div className="mt-2">
                <ScoreBar score={item.skor} label={{ id: `Skor kepatuhan ${item.nama}`, en: `Compliance score ${item.nama}` }} />
              </div>
              <p className="mt-1.5 text-base text-text-muted"><T id="Audit terakhir:" en="Last audit:" /> <LocalizedDate date={item.auditTerakhir} /></p>
            </>
          )}
        </div>

        <div>
          <h4 className="text-base font-semibold"><T id="Fasilitas yang memenuhi standar" en="Facilities meeting standards" /></h4>
          {item.audited ? (
            <ul className="mt-2 grid grid-cols-3 gap-2">
              {FACILITIES.map((f) => {
                const ok = item.fasilitas.includes(f.key);
                return (
                  <li
                    key={f.key}
                    className={`relative flex min-h-11 flex-col items-center gap-1 rounded-control border px-1 pt-2 pb-1.5 text-center ${ok ? "border-status-memenuhi-border bg-status-memenuhi-bg text-status-memenuhi" : "border-border bg-surface-muted text-text-muted"}`}
                  >
                    <Icon name={FACILITY_ICON[f.key]} className="size-6" />
                    {/* Status ditandai ikon (centang/silang) + teks sr-only, bukan opacity.
                        text-surface: putih di mode normal (5.02:1 / 6.47:1), hitam di atas kuning saat Kontras Tinggi. */}
                    <span className={`absolute top-1 right-1 grid size-4 place-items-center rounded-pill ${ok ? "bg-status-memenuhi-solid" : "bg-status-gagal-solid"} text-surface`}>
                      <Icon name={ok ? "checkSmall" : "closeSmall"} className="size-4" />
                    </span>
                    <span className="text-xs leading-tight font-semibold">
                      <T id={f.label} en={f.labelEn} />
                      <span className="sr-only">: {ok ? <T id="memenuhi standar" en="meets standard" /> : <T id="belum memenuhi standar" en="does not meet standard yet" />}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-2 flex items-start gap-2 rounded-control border border-dashed border-outline bg-surface-muted px-3 py-2.5 text-base text-text-muted">
              <Icon name="schedule" className="mt-0.5 size-5" />
              <T id="Belum dinilai: gedung ini belum diaudit." en="Not assessed yet: this building has not been audited." />
            </p>
          )}
        </div>

        <div className="mt-auto flex flex-wrap items-start gap-2 border-t border-border pt-4">
          <Link
            href={`/institutions/${item.id}`}
            aria-describedby={titleId}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-control bg-brand px-4 text-base font-semibold text-on-brand hover:bg-brand-hover"
          >
            <T id="Lihat detail" en="View details" />
            <Icon name="arrowForward" className="size-5" />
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
      </div>
    </li>
  );
}
