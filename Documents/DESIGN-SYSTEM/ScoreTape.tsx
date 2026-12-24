const ticks = (color: string) => ({
  backgroundImage: `repeating-linear-gradient(90deg, ${color} 0 1px, transparent 1px 2%), repeating-linear-gradient(90deg, ${color} 0 2px, transparent 2px 10%)`,
  backgroundSize: "100% 25%, 100% 50%",
  backgroundRepeat: "no-repeat",
});

type Props = {
  /** 0 sampai 100 */
  score: number;
  height?: number;
  /** true bila berada di atas permukaan biru tua */
  onPaint?: boolean;
};

/** Skor sebagai meteran ukur. Angka skor harus selalu tampil sebagai teks di dekatnya. */
export function ScoreTape({ score, height = 28, onPaint = false }: Props) {
  const value = Math.min(100, Math.max(0, score));
  return (
    <div
      role="img"
      aria-label={`Skor ${value.toLocaleString("id-ID")} dari 100`}
      style={{
        position: "relative",
        height,
        overflow: "hidden",
        borderRadius: 5,
        border: `1px solid ${onPaint ? "#8FB574" : "var(--input-line)"}`,
        background: onPaint ? "transparent" : "var(--track)",
      }}
    >
      <div style={{ position: "absolute", inset: 0, ...ticks(onPaint ? "#F0F7E9" : "var(--input-line)") }} />
      {value > 0 && (
        <div
          style={{
            position: "absolute",
            insetBlock: 0,
            left: 0,
            width: `${value}%`,
            overflow: "hidden",
            background: "var(--score)",
          }}
        >
          <div
            style={{
              position: "absolute",
              insetBlock: 0,
              left: 0,
              width: `${10000 / value}%`,
              ...ticks("var(--on-score)"),
            }}
          />
          <div
            style={{
              position: "absolute",
              insetBlock: 0,
              right: 0,
              width: onPaint ? 8 : 5,
              background: onPaint ? "#FFFFFF" : "var(--on-score)",
            }}
          />
        </div>
      )}
    </div>
  );
}
