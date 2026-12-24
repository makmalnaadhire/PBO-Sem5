import type { CSSProperties } from "react";
import { formatScoreValue } from "@/lib/score";

const ODOMETER_LINE_HEIGHT_EM = 1.1;

export function ScoreOdometer({ score }: { score: number }) {
  const formatted = formatScoreValue(score);
  const style = {
    "--odometer-line": `${ODOMETER_LINE_HEIGHT_EM}em`,
  } as CSSProperties;

  return (
    <span className="score-odometer" style={style}>
      <span className="sr-only">{formatted}</span>
      <span aria-hidden="true" className="score-odometer-visual">
        {Array.from(formatted).map((character, index) => {
          if (!/[0-9]/.test(character)) {
            return (
              <span key={index} className="score-odometer-separator">
                {character}
              </span>
            );
          }
          const digit = Number(character);
          return (
            <span
              key={index}
              className="score-odometer-digit"
              aria-hidden="true"
            >
              <span
                className="score-odometer-reel"
                style={
                  {
                    "--score-shift": `${-digit * ODOMETER_LINE_HEIGHT_EM}em`,
                  } as CSSProperties
                }
              >
                {Array.from({ length: 10 }, (_, value) => (
                  <span key={value}>{value}</span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
