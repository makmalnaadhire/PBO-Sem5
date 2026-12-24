const ticks = (color: string, compact: boolean) => ({
  backgroundImage: compact
    ? `repeating-linear-gradient(90deg, ${color} 0 2px, transparent 2px 10%)`
    : `repeating-linear-gradient(90deg, ${color} 0 1px, transparent 1px 2%), repeating-linear-gradient(90deg, ${color} 0 2px, transparent 2px 10%)`,
  backgroundSize: compact ? "100% 100%" : "100% 14px, 100% 28px",
  backgroundRepeat: "no-repeat",
});

type Props = {
  /** 0 sampai 100 */
  score: number;
  height?: number;
  /** true bila berada di atas permukaan biru tua */
  onPaint?: boolean;
  /** untuk lebar di bawah 200px: hanya garis tiap 10% */
  compact?: boolean;
  /** animasi isi pita sekali saat halaman detail dibuka */
  animated?: boolean;
};

/** Skor sebagai meteran ukur. Angka skor harus selalu tampil sebagai teks di dekatnya. */
export function ScoreTape({
  score,
  height = 28,
  onPaint = false,
  compact = false,
  animated = false,
}: Props) {
  const value = Math.min(100, Math.max(0, score));
  return (
    <div
      className="score-tape"
      role="img"
      aria-label={`Skor ${value.toLocaleString("id-ID")} dari 100`}
      style={{
        position: "relative",
        height,
        overflow: "hidden",
        borderRadius: 5,
        border: `1px solid ${
          onPaint ? "var(--paint-glint)" : "var(--input-line)"
        }`,
        background: onPaint ? "transparent" : "var(--track)",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          ...ticks(
            onPaint ? "var(--on-paint-muted)" : "var(--input-line)",
            compact,
          ),
        }}
      />
      {value > 0 && (
        <div
          className={`score-tape-fill${animated ? " score-tape-fill--animated" : ""}`}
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
              ...ticks("var(--on-score)", compact),
            }}
          />
          <div
            style={{
              position: "absolute",
              insetBlock: 0,
              right: 0,
              width: onPaint ? 8 : 5,
              background: onPaint ? "var(--on-paint)" : "var(--on-score)",
            }}
          />
        </div>
      )}
    </div>
  );
}
