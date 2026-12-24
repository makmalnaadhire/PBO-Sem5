export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      aria-hidden="true"
      style={{ flex: "none" }}
    >
      <rect width="28" height="28" rx="6" fill="var(--score)" />
      <path
        d="M7 6v16M7 7h13M7 11h6M7 14h10M7 17h6M7 21h13"
        stroke="var(--on-score)"
        strokeWidth="2"
        fill="none"
      />
    </svg>
  );
}
