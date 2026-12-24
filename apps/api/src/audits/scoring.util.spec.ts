import { describe, expect, it } from 'vitest';
import {
  buildScoreCapReason,
  calculateFinalScore,
  roundScore,
  summarizeScoreSnapshot,
  weightedAverage,
  type CriticalScoreItem,
} from './scoring.util.js';

const INDICATORS = [
  { indicatorId: 'parkir', indicatorName: 'Parkir disabilitas', weight: 8, isCritical: false },
  { indicatorId: 'jalur', indicatorName: 'Jalur ke gedung', weight: 12, isCritical: false },
  {
    indicatorId: 'ramp',
    indicatorName: 'Ramp atau akses tanpa tangga',
    weight: 20,
    isCritical: true,
  },
  {
    indicatorId: 'pintu',
    indicatorName: 'Pintu masuk utama',
    weight: 15,
    isCritical: true,
  },
  { indicatorId: 'koridor', indicatorName: 'Koridor', weight: 8, isCritical: false },
  { indicatorId: 'pintu-ruangan', indicatorName: 'Pintu ruangan', weight: 7, isCritical: false },
  { indicatorId: 'antarlantai', indicatorName: 'Akses antarlantai', weight: 10, isCritical: false },
  { indicatorId: 'toilet', indicatorName: 'Toilet disabilitas', weight: 15, isCritical: false },
  { indicatorId: 'rambu', indicatorName: 'Rambu dan informasi', weight: 5, isCritical: false },
] as const;

function scoreAll(
  overrides: Partial<Record<(typeof INDICATORS)[number]['indicatorId'], number>> = {},
): CriticalScoreItem[] {
  return INDICATORS.map((indicator) => ({
    indicatorId: indicator.indicatorId,
    indicatorName: indicator.indicatorName,
    weight: indicator.weight,
    isCritical: indicator.isCritical,
    score: overrides[indicator.indicatorId] ?? 100,
  }));
}

describe('scoring util', () => {
  it('menghitung rata-rata berbobot dan membulatkan dua desimal', () => {
    expect(
      weightedAverage([
        { weight: 2, score: 80 },
        { weight: 1, score: 50 },
      ]),
    ).toBe(70);
    expect(
      weightedAverage([
        { weight: 1, score: 33.33 },
        { weight: 1, score: 66.66 },
      ]),
    ).toBe(50);
    expect(roundScore(12.345)).toBe(12.35);
  });

  it('menolak total bobot nol atau negatif', () => {
    expect(() => weightedAverage([])).toThrow(RangeError);
    expect(() =>
      weightedAverage([{ weight: 0, score: 80 }]),
    ).toThrow(RangeError);
    expect(() =>
      weightedAverage([{ weight: -1, score: 80 }]),
    ).toThrow(RangeError);
  });

  it('tetap valid untuk satu indikator', () => {
    expect(weightedAverage([{ weight: 5, score: 75.5 }])).toBe(75.5);
  });

  it('membatasi skor ke 49 saat Ramp bernilai 0', () => {
    const result = calculateFinalScore(scoreAll({ ramp: 0 }));
    expect(result.computedScore).toBe(80);
    expect(result.finalScore).toBe(49);
    expect(result.capped).toBe(true);
    expect(result.criticalCauses).toEqual([
      {
        indicatorId: 'ramp',
        indicatorName: 'Ramp atau akses tanpa tangga',
        score: 0,
      },
    ]);
    expect(
      buildScoreCapReason(
        result.computedScore,
        result.finalScore,
        result.criticalCauses,
      ),
    ).toBe(
      'Skor hitungan 80, dibatasi menjadi 49 karena Ramp atau akses tanpa tangga bernilai 0.',
    );
  });

  it('membatasi skor saat dua indikator kritis bernilai 0', () => {
    const result = calculateFinalScore(scoreAll({ ramp: 0, pintu: 0 }));
    expect(result.computedScore).toBe(65);
    expect(result.finalScore).toBe(49);
    expect(result.criticalCauses).toHaveLength(2);
    expect(
      buildScoreCapReason(
        result.computedScore,
        result.finalScore,
        result.criticalCauses,
      ),
    ).toBe(
      'Skor hitungan 65, dibatasi menjadi 49 karena Ramp atau akses tanpa tangga bernilai 0 dan Pintu masuk utama bernilai 0.',
    );
  });

  it('membatasi skor saat indikator kritis bernilai 29', () => {
    const result = calculateFinalScore(scoreAll({ ramp: 29 }));
    expect(result.computedScore).toBe(85.8);
    expect(result.finalScore).toBe(49);
    expect(result.capped).toBe(true);
    expect(
      buildScoreCapReason(
        result.computedScore,
        result.finalScore,
        result.criticalCauses,
      ),
    ).toBe(
      'Skor hitungan 85,8, dibatasi menjadi 49 karena Ramp atau akses tanpa tangga bernilai 29.',
    );
  });

  it('tidak membatasi skor saat indikator kritis bernilai 30', () => {
    const result = calculateFinalScore(scoreAll({ ramp: 30 }));
    expect(result.computedScore).toBe(86);
    expect(result.finalScore).toBe(86);
    expect(result.capped).toBe(false);
    expect(result.criticalCauses).toEqual([]);
  });

  it('tidak menaikkan skor 20 menjadi 49', () => {
    const result = calculateFinalScore(scoreAll({
      parkir: 20,
      jalur: 20,
      ramp: 20,
      pintu: 20,
      koridor: 20,
      'pintu-ruangan': 20,
      antarlantai: 20,
      toilet: 20,
      rambu: 20,
    }));
    expect(result.computedScore).toBe(20);
    expect(result.finalScore).toBe(20);
    expect(result.capped).toBe(false);
  });

  it('tidak membatasi skor saat indikator non-kritis bernilai 0', () => {
    const result = calculateFinalScore(scoreAll({ toilet: 0 }));
    expect(result.computedScore).toBe(85);
    expect(result.finalScore).toBe(85);
    expect(result.capped).toBe(false);
  });

  it('snapshot lama tanpa skor hitungan memakai skor akhir tanpa alasan pembatasan', () => {
    const summary = summarizeScoreSnapshot(null, 80, [], []);
    expect(summary.computedScore).toBe(80);
    expect(summary.finalScore).toBe(80);
    expect(summary.capped).toBe(false);
    expect(summary.capReason).toBeNull();
  });
});
