"use client";

import { useState } from "react";
import { RATING_GUIDE, exampleScore } from "@/lib/audit-guide";
import { scoreCategory } from "@/lib/score";
import { ScoreOdometer } from "./score-odometer";
import { ScoreTape } from "./ScoreTape";

/** Contoh hitungan: pengunjung mengubah nilai ramp dan melihat efeknya. */
export function ScoreExample() {
  const [ramp, setRamp] = useState(0);
  const result = exampleScore(ramp);
  const category = scoreCategory(result.final);

  return (
    <div className="surface-panel grid gap-x-12 gap-y-8 p-5 sm:p-7 lg:grid-cols-2">
      <fieldset className="min-w-0">
        <legend className="text-lg font-bold">
          Berapa nilai ramp tempat ini?
        </legend>
        <p className="mt-1 text-[0.9375rem] leading-6 text-muted">
          Delapan indikator lain dianggap sempurna, yaitu 100.
        </p>
        <div className="mt-4 grid gap-2">
          {RATING_GUIDE.map((option) => (
            <label key={option.value} className="rating-option">
              <input
                type="radio"
                name="contoh-ramp"
                value={option.value}
                checked={ramp === option.value}
                onChange={() => setRamp(option.value)}
                className="h-5 w-5 flex-none accent-[var(--primary)]"
              />
              <strong className="w-9 flex-none text-right tabular-nums">
                {option.value}
              </strong>
              <span className="min-w-0 text-[0.9375rem] leading-snug">
                {option.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="min-w-0 self-center">
        <div aria-hidden="true">
          <span className="score-odometer-frame block text-[clamp(5rem,12vw,7.5rem)] leading-[0.9] font-extrabold tracking-[-0.06em] tabular-nums">
            <ScoreOdometer key={ramp} score={result.final} />
          </span>
          <div className="mt-5">
            <ScoreTape key={ramp} score={result.final} height={36} animated />
          </div>
        </div>
        <p role="status" className="mt-4 min-h-[5.25rem] leading-7">
          <strong>
            Skor akhir {result.final}, {category.label.toLowerCase()}.
          </strong>{" "}
          {result.capped
            ? `Skor hitungannya ${result.computed}, tetapi dibatasi menjadi 49 karena ramp termasuk syarat kritis dan nilainya di bawah 30.`
            : "Tidak ada pembatasan, jadi skor akhir sama dengan skor hitungan."}
        </p>
      </div>
    </div>
  );
}
