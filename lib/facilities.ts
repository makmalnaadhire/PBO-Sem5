export const FACILITIES = [
  { key: "ramp", label: "Jalur landai (ramp)", labelEn: "Accessible ramp", match: /ramp|landai/i },
  { key: "lift", label: "Lift", labelEn: "Elevator", match: /\blift\b/i },
  { key: "toilet", label: "Toilet disabilitas", labelEn: "Accessible restroom", match: /toilet disabilitas/i },
  { key: "guiding", label: "Guiding block", labelEn: "Tactile paving", match: /guiding|pemandu/i },
  { key: "parkir", label: "Parkir khusus", labelEn: "Accessible parking", match: /parkir/i },
  { key: "braille", label: "Penanda braille", labelEn: "Braille signage", match: /braille/i },
] as const;

export type FacilityKey = (typeof FACILITIES)[number]["key"];

export const FACILITY_KEYS: string[] = FACILITIES.map((f) => f.key);

export function availableFacilities(
  responses: { status_nilai: string; indicator: { nama_indikator: string } }[],
): FacilityKey[] {
  const met = responses.filter((r) => r.status_nilai === "memenuhi");
  return FACILITIES.filter((f) => met.some((r) => f.match.test(r.indicator.nama_indikator))).map((f) => f.key);
}

/**
 * Indikator audit yang cocok dengan fasilitas `key` dan bernilai tidak_memenuhi,
 * atau null. Dipakai, misalnya, untuk menampilkan peringatan akses vertikal
 * hanya bila indikator lift pada audit published memang tidak memenuhi.
 */
export function failedFacilityIndicator<T extends { nama: string; status: string }>(items: T[], key: FacilityKey): T | null {
  const facility = FACILITIES.find((f) => f.key === key);
  if (!facility) return null;
  return items.find((item) => item.status === "tidak_memenuhi" && facility.match.test(item.nama)) ?? null;
}
