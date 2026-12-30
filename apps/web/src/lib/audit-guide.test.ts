import { describe, expect, it } from "vitest";
import { AUDIT_STAGES, exampleScore } from "./audit-guide";

describe("Panduan audit publik", () => {
  it("bobot tiap tahap sama dengan jumlah indikatornya dan totalnya 100", () => {
    for (const stage of AUDIT_STAGES) {
      expect(
        stage.indicators.reduce((sum, item) => sum + item.weight, 0),
      ).toBe(stage.weight);
    }
    expect(AUDIT_STAGES.reduce((sum, item) => sum + item.weight, 0)).toBe(100);
  });

  it("membatasi skor contoh menjadi 49 hanya saat ramp di bawah 30", () => {
    expect(exampleScore(0)).toEqual({ computed: 80, final: 49, capped: true });
    expect(exampleScore(30)).toEqual({
      computed: 86,
      final: 86,
      capped: false,
    });
    expect(exampleScore(60).final).toBe(92);
    expect(exampleScore(100).final).toBe(100);
  });
});
