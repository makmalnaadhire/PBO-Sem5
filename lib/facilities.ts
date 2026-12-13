export const FACILITIES = [
  { key: "ramp", label: "Jalur landai (ramp)", match: /ramp|landai/i },
  { key: "lift", label: "Lift", match: /\blift\b/i },
  { key: "toilet", label: "Toilet disabilitas", match: /toilet disabilitas/i },
  { key: "guiding", label: "Guiding block", match: /guiding|pemandu/i },
  { key: "parkir", label: "Parkir khusus", match: /parkir/i },
  { key: "braille", label: "Penanda braille", match: /braille/i },
] as const;

export type FacilityKey = (typeof FACILITIES)[number]["key"];

export const FACILITY_KEYS: string[] = FACILITIES.map((f) => f.key);

export function availableFacilities(
  responses: { status_nilai: string; indicator: { nama_indikator: string } }[],
): FacilityKey[] {
  const met = responses.filter((r) => r.status_nilai === "memenuhi");
  return FACILITIES.filter((f) => met.some((r) => f.match.test(r.indicator.nama_indikator))).map((f) => f.key);
}
