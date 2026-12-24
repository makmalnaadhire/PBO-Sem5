export interface ScoreCategory {
  key: "kurang" | "cukup" | "baik" | "sangat-baik";
  label: string;
  range: string;
  min: number;
  max: number;
}

export const SCORE_CATEGORIES: ScoreCategory[] = [
  { key: "kurang", label: "Kurang", range: "0–49", min: 0, max: 49 },
  { key: "cukup", label: "Cukup", range: "50–69", min: 50, max: 69 },
  { key: "baik", label: "Baik", range: "70–89", min: 70, max: 89 },
  {
    key: "sangat-baik",
    label: "Sangat baik",
    range: "90–100",
    min: 90,
    max: 100,
  },
];

export function scoreCategory(score: number): ScoreCategory {
  if (score < 50) {
    return SCORE_CATEGORIES[0];
  }
  if (score < 70) {
    return SCORE_CATEGORIES[1];
  }
  if (score < 90) {
    return SCORE_CATEGORIES[2];
  }
  return SCORE_CATEGORIES[3];
}

export function formatScoreValue(score: number): string {
  return score.toLocaleString("id-ID", { maximumFractionDigits: 2 });
}
