export interface WeightedScoreItem {
  weight: number;
  score: number;
}

export interface CriticalScoreItem extends WeightedScoreItem {
  indicatorId: string;
  indicatorName: string;
  isCritical: boolean;
}

export interface CriticalScoreCause {
  indicatorId: string;
  indicatorName: string;
  score: number;
}

export interface CalculatedScore {
  computedScore: number;
  finalScore: number;
  criticalCauses: CriticalScoreCause[];
  capped: boolean;
}

export interface SnapshotScoreItemRef {
  indicatorId: string;
  indicatorName: string;
  score: number;
}

export interface SnapshotScoreSummary extends CalculatedScore {
  capReason: string | null;
}

export const CRITICAL_SCORE_THRESHOLD = 30;
export const CRITICAL_SCORE_CAP = 49;

export function roundScore(value: number): number {
  return Math.round(value * 100) / 100;
}

export function weightedAverage(items: WeightedScoreItem[]): number {
  const totalWeight = items.reduce((total, item) => total + item.weight, 0);
  if (!(totalWeight > 0)) {
    throw new RangeError('Total bobot harus lebih dari 0.');
  }
  const weightedTotal = items.reduce(
    (total, item) => total + item.weight * item.score,
    0,
  );
  return roundScore(weightedTotal / totalWeight);
}

export function calculateFinalScore(items: CriticalScoreItem[]): CalculatedScore {
  const computedScore = weightedAverage(items);
  const criticalBelowThreshold = items.filter(
    (item) => item.isCritical && item.score < CRITICAL_SCORE_THRESHOLD,
  );
  if (criticalBelowThreshold.length === 0) {
    return {
      computedScore,
      finalScore: computedScore,
      criticalCauses: [],
      capped: false,
    };
  }

  const finalScore = roundScore(
    Math.min(computedScore, CRITICAL_SCORE_CAP),
  );
  const capped = finalScore < computedScore;
  return {
    computedScore,
    finalScore,
    criticalCauses: capped
      ? criticalBelowThreshold.map((item) => ({
          indicatorId: item.indicatorId,
          indicatorName: item.indicatorName,
          score: item.score,
        }))
      : [],
    capped,
  };
}

export function formatScoreForReason(score: number): string {
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 2,
  }).format(roundScore(score));
}

export function buildScoreCapReason(
  computedScore: number,
  finalScore: number,
  causes: CriticalScoreCause[],
): string | null {
  if (!(finalScore < computedScore) || causes.length === 0) {
    return null;
  }
  const causeLabels = causes.map(
    (cause) =>
      `${cause.indicatorName} bernilai ${formatScoreForReason(cause.score)}`,
  );
  const list =
    causeLabels.length === 1
      ? causeLabels[0]
      : `${causeLabels.slice(0, -1).join(', ')} dan ${causeLabels[causeLabels.length - 1]}`;
  return `Skor hitungan ${formatScoreForReason(computedScore)}, dibatasi menjadi ${formatScoreForReason(finalScore)} karena ${list}.`;
}

export function summarizeScoreSnapshot(
  computedScore: number | null | undefined,
  finalScore: number,
  criticalIndicatorIds: string[],
  items: SnapshotScoreItemRef[],
): SnapshotScoreSummary {
  const computed =
    computedScore === null || computedScore === undefined
      ? finalScore
      : computedScore;
  const itemByIndicator = new Map(
    items.map((item) => [item.indicatorId, item]),
  );
  const criticalCauses = criticalIndicatorIds.map((indicatorId) => {
    const item = itemByIndicator.get(indicatorId);
    return {
      indicatorId,
      indicatorName: item?.indicatorName ?? 'Indikator',
      score: item?.score ?? 0,
    };
  });
  const capReason = buildScoreCapReason(computed, finalScore, criticalCauses);
  return {
    computedScore: computed,
    finalScore,
    criticalCauses,
    capped: capReason !== null,
    capReason,
  };
}
