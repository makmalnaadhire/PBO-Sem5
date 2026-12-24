export function BrandMark({ size = 28 }: { size?: number }) {
  const dimension = `${size / 16}rem`;

  return (
    <svg
      width={dimension}
      height={dimension}
      viewBox="0 0 64 64"
      aria-hidden="true"
      style={{ flex: "none" }}
    >
      <rect width="64" height="64" rx="14" fill="#3B7BE0" />
      <path
        d="M26 28H46V36H29.5V44H54V52H26Z"
        fill="#BFD7FF"
        stroke="#BFD7FF"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M10 12H54V20H29.5V52H21.5V20H10Z"
        fill="#FFFFFF"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
