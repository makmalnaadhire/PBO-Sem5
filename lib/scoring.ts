export type ResponseValue = "memenuhi" | "sebagian" | "tidak_memenuhi" | "na";
export type Compliance = "patuh" | "perlu_perbaikan" | "kritis";

export const ITEM_SCORE: Record<ResponseValue, number | null> = {
  memenuhi: 100,
  sebagian: 50,
  tidak_memenuhi: 0,
  na: null,
};

export type ScoredItem = {
  zoneId: number;
  bobot: number;
  status: ResponseValue;
};

export type ZoneWeight = { zoneId: number; bobot: number };

export function zoneScore(items: ScoredItem[]): number | null {
  let sum = 0;
  let weights = 0;
  for (const item of items) {
    const nilai = ITEM_SCORE[item.status];
    if (nilai === null) continue;
    sum += nilai * item.bobot;
    weights += item.bobot;
  }
  return weights === 0 ? null : sum / weights;
}

export function totalScore(items: ScoredItem[], zones: ZoneWeight[]): number {
  let sum = 0;
  let weights = 0;
  for (const zone of zones) {
    const score = zoneScore(items.filter((i) => i.zoneId === zone.zoneId));
    if (score === null) continue;
    sum += score * zone.bobot;
    weights += zone.bobot;
  }
  return weights === 0 ? 0 : Math.round((sum / weights) * 100) / 100;
}

export function complianceFor(score: number): Compliance {
  if (score >= 80) return "patuh";
  if (score >= 50) return "perlu_perbaikan";
  return "kritis";
}
