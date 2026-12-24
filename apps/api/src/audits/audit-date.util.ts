export interface StageCompletionRecord {
  stage: number;
  completedAt: Date | null;
}

export function latestStageCompletion(
  stageResults: StageCompletionRecord[],
  requiredStages: Iterable<number>,
): Date | null {
  const allowed = new Set(requiredStages);
  let latest: Date | null = null;

  for (const result of stageResults) {
    if (!allowed.has(result.stage) || !result.completedAt) {
      continue;
    }
    if (!latest || result.completedAt.getTime() > latest.getTime()) {
      latest = result.completedAt;
    }
  }
  return latest;
}
