import { useId } from "react";

type Variant = "tall" | "short";

/**
 * Lapisan cat metalik. Letakkan sebagai anak pertama elemen ber-class "paint-surface".
 * "tall": bagian atas direktori dan detail institusi (tinggi sekitar 440-540px).
 * "short": header, menu samping admin, panel ringkasan, dan halaman lain.
 * Bentuk garis sudah diatur agar tidak lewat di belakang teks. Jangan diubah tanpa mengukur kontras.
 */
export function MetallicPaint({ variant = "short" }: { variant?: Variant }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1280 520"
      preserveAspectRatio="xMidYMin slice"
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", zIndex: -1 }}
    >
      {variant === "tall" ? <Tall id={id} /> : <Short id={id} />}
    </svg>
  );
}

function Tall({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`a${id}`} gradientUnits="userSpaceOnUse" x1="200" y1="0" x2="330" y2="520">
          <stop offset="0" style={{ stopColor: "var(--paint-body)", stopOpacity: 1 }} />
          <stop offset="0.28" style={{ stopColor: "var(--paint-shadow)", stopOpacity: 1 }} />
          <stop offset="0.62" style={{ stopColor: "var(--paint-shadow)", stopOpacity: 1 }} />
          <stop offset="1" style={{ stopColor: "var(--paint-shadow)", stopOpacity: 1 }} />
        </linearGradient>
        <linearGradient id={`c${id}`} gradientUnits="userSpaceOnUse" x1="620" y1="250" x2="690" y2="520">
          <stop offset="0" style={{ stopColor: "var(--paint-lit)", stopOpacity: 1 }} />
          <stop offset="0.2" style={{ stopColor: "var(--paint-lit)", stopOpacity: 1 }} />
          <stop offset="0.62" style={{ stopColor: "var(--paint-body)", stopOpacity: 1 }} />
          <stop offset="1" style={{ stopColor: "var(--paint-shadow)", stopOpacity: 1 }} />
        </linearGradient>
        <linearGradient id={`e${id}`} gradientUnits="userSpaceOnUse" x1="300" y1="0" x2="430" y2="300">
          <stop offset="0" style={{ stopColor: "var(--paint-lit)", stopOpacity: 0.75 }} />
          <stop offset="0.32" style={{ stopColor: "var(--paint-body)", stopOpacity: 0.5 }} />
          <stop offset="0.6" style={{ stopColor: "var(--paint-shadow)", stopOpacity: 0 }} />
        </linearGradient>
        <linearGradient id={`s${id}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1280" y2="0">
          <stop offset="0" style={{ stopColor: "var(--paint-glint)", stopOpacity: 0 }} />
          <stop offset="0.3" style={{ stopColor: "var(--paint-glint)", stopOpacity: 0.12 }} />
          <stop offset="0.62" style={{ stopColor: "var(--paint-glint)", stopOpacity: 0.8 }} />
          <stop offset="0.8" style={{ stopColor: "var(--paint-glint)", stopOpacity: 1 }} />
          <stop offset="1" style={{ stopColor: "var(--paint-glint)", stopOpacity: 0.6 }} />
        </linearGradient>
        <filter id={`n${id}`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="7" />
          <feColorMatrix values="0 0 0 0 0.86  0 0 0 0 1  0 0 0 0 0.62  0 0 0 5 -2.7" />
        </filter>
        <filter id={`b${id}`} x="-5%" y="-200%" width="110%" height="500%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <clipPath id={`k${id}`}>
          <path d="M-20 414C240 400 520 308 860 274S1180 262 1300 252V540H-20Z" />
        </clipPath>
      </defs>
      <rect width="1280" height="520" fill={`url(#a${id})`} />
      <path d="M-20 -20H1300V20C1000 52 640 60 -20 128Z" fill={`url(#e${id})`} />
      <path d="M-20 414C240 400 520 308 860 274S1180 262 1300 252V540H-20Z" fill={`url(#c${id})`} />
      <path
        className="paint-glint-line"
        d="M-20 414C240 400 520 308 860 274S1180 262 1300 252"
        fill="none"
        stroke={`url(#s${id})`}
        strokeWidth="9"
        filter={`url(#b${id})`}
      />
      <path
        className="paint-glint-line"
        d="M-20 414C240 400 520 308 860 274S1180 262 1300 252"
        fill="none"
        stroke={`url(#s${id})`}
        strokeWidth="1.6"
      />
      <g clipPath={`url(#k${id})`}>
        <rect width="1280" height="520" filter={`url(#n${id})`} opacity="0.1" />
      </g>
    </>
  );
}

function Short({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`a${id}`} gradientUnits="userSpaceOnUse" x1="200" y1="0" x2="330" y2="520">
          <stop offset="0" style={{ stopColor: "var(--paint-body)", stopOpacity: 1 }} />
          <stop offset="0.28" style={{ stopColor: "var(--paint-shadow)", stopOpacity: 1 }} />
          <stop offset="0.62" style={{ stopColor: "var(--paint-shadow)", stopOpacity: 1 }} />
          <stop offset="1" style={{ stopColor: "var(--paint-shadow)", stopOpacity: 1 }} />
        </linearGradient>
        <linearGradient id={`c${id}`} gradientUnits="userSpaceOnUse" x1="620" y1="250" x2="690" y2="520">
          <stop offset="0" style={{ stopColor: "var(--paint-lit)", stopOpacity: 1 }} />
          <stop offset="0.2" style={{ stopColor: "var(--paint-lit)", stopOpacity: 1 }} />
          <stop offset="0.62" style={{ stopColor: "var(--paint-body)", stopOpacity: 1 }} />
          <stop offset="1" style={{ stopColor: "var(--paint-shadow)", stopOpacity: 1 }} />
        </linearGradient>
        <linearGradient id={`e${id}`} gradientUnits="userSpaceOnUse" x1="300" y1="0" x2="430" y2="300">
          <stop offset="0" style={{ stopColor: "var(--paint-lit)", stopOpacity: 0.75 }} />
          <stop offset="0.32" style={{ stopColor: "var(--paint-body)", stopOpacity: 0.5 }} />
          <stop offset="0.6" style={{ stopColor: "var(--paint-shadow)", stopOpacity: 0 }} />
        </linearGradient>
        <linearGradient id={`s${id}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1280" y2="0">
          <stop offset="0" style={{ stopColor: "var(--paint-glint)", stopOpacity: 0 }} />
          <stop offset="0.3" style={{ stopColor: "var(--paint-glint)", stopOpacity: 0.12 }} />
          <stop offset="0.62" style={{ stopColor: "var(--paint-glint)", stopOpacity: 0.8 }} />
          <stop offset="0.8" style={{ stopColor: "var(--paint-glint)", stopOpacity: 1 }} />
          <stop offset="1" style={{ stopColor: "var(--paint-glint)", stopOpacity: 0.6 }} />
        </linearGradient>
        <filter id={`n${id}`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="7" />
          <feColorMatrix values="0 0 0 0 0.86  0 0 0 0 1  0 0 0 0 0.62  0 0 0 5 -2.7" />
        </filter>
        <filter id={`b${id}`} x="-5%" y="-200%" width="110%" height="500%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <clipPath id={`k${id}`}>
          <path d="M-20 352C260 330 520 262 800 214S1180 160 1300 138V540H-20Z" />
        </clipPath>
      </defs>
      <rect width="1280" height="520" fill={`url(#a${id})`} />
      <path d="M-20 -20H1300V20C1000 52 640 60 -20 128Z" fill={`url(#e${id})`} />
      <path d="M-20 352C260 330 520 262 800 214S1180 160 1300 138V540H-20Z" fill={`url(#c${id})`} />
      <path
        className="paint-glint-line"
        d="M-20 352C260 330 520 262 800 214S1180 160 1300 138"
        fill="none"
        stroke={`url(#s${id})`}
        strokeWidth="9"
        filter={`url(#b${id})`}
      />
      <path
        className="paint-glint-line"
        d="M-20 352C260 330 520 262 800 214S1180 160 1300 138"
        fill="none"
        stroke={`url(#s${id})`}
        strokeWidth="1.6"
      />
      <g clipPath={`url(#k${id})`}>
        <rect width="1280" height="520" filter={`url(#n${id})`} opacity="0.1" />
      </g>
    </>
  );
}
