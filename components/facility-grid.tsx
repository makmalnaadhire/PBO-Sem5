import { FACILITIES, type FacilityKey } from "@/lib/facilities";
import { Icon, type IconName } from "./icons";
import { T } from "./ui-preferences";

// Piktogram per fasilitas (Material Symbols). Penanda braille memakai touch_app
// karena Material Symbols tidak punya ikon braille.
export const FACILITY_ICON: Record<FacilityKey, IconName> = {
  ramp: "accessible",
  lift: "elevator",
  toilet: "wc",
  guiding: "blind",
  parkir: "parking",
  braille: "touchApp",
};

/**
 * Deretan piktogram fasilitas. Status ditandai ikon centang/silang + teks
 * (sr-only pada versi ringkas, terlihat pada versi lengkap), tidak pernah opacity.
 * "Belum memenuhi standar", bukan "tidak ada": data berasal dari indikator audit.
 */
export function FacilityGrid({ available, variant = "compact" }: { available: FacilityKey[]; variant?: "compact" | "full" }) {
  if (variant === "full") {
    return (
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {FACILITIES.map((f) => {
          const ok = available.includes(f.key);
          return (
            <li key={f.key} className={`flex items-center gap-3 rounded-card border p-3 ${ok ? "border-status-memenuhi-border bg-status-memenuhi-bg" : "border-border bg-surface"}`}>
              <span aria-hidden="true" className={`grid size-11 shrink-0 place-items-center rounded-control ${ok ? "bg-status-memenuhi-solid text-surface" : "bg-surface-muted text-text-muted"}`}>
                <Icon name={FACILITY_ICON[f.key]} className="size-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-semibold text-text"><T id={f.label} en={f.labelEn} /></span>
                <span className={`mt-0.5 flex items-center gap-1 text-base ${ok ? "text-status-memenuhi" : "text-status-gagal"}`}>
                  <Icon name={ok ? "checkCircle" : "cancel"} className="size-4" />
                  {ok ? <T id="Memenuhi standar" en="Meets standard" /> : <T id="Belum memenuhi standar" en="Does not meet standard yet" />}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <ul className="grid grid-cols-3 gap-2">
      {FACILITIES.map((f) => {
        const ok = available.includes(f.key);
        return (
          <li
            key={f.key}
            className={`relative flex min-h-11 flex-col items-center gap-1 rounded-control border px-1 pt-2 pb-1.5 text-center ${ok ? "border-status-memenuhi-border bg-status-memenuhi-bg text-status-memenuhi" : "border-border bg-surface-muted text-text-muted"}`}
          >
            <Icon name={FACILITY_ICON[f.key]} className="size-6" />
            {/* text-surface: putih di mode normal (5.02:1 / 6.47:1), hitam di atas kuning saat Kontras Tinggi. */}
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
  );
}
