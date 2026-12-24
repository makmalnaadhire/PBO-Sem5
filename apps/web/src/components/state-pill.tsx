import type { ReactNode } from "react";

export type StatePillTone =
  | "neutral"
  | "info"
  | "progress"
  | "warning"
  | "danger"
  | "archived";

const TONE_TOKEN: Record<StatePillTone, string> = {
  neutral: "submitted",
  info: "assigned",
  progress: "in-audit",
  warning: "pending-monitor",
  danger: "rejected",
  archived: "archived",
};

const TONE_ICON: Record<StatePillTone, ReactNode> = {
  neutral: <path d="M5 12h14" />,
  info: <path d="M20 6 9 17l-5-5" />,
  progress: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  warning: (
    <>
      <path d="M12 3 2 20h20L12 3z" />
      <path d="M12 9v4M12 17h.01" />
    </>
  ),
  danger: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 9l6 6M15 9l-6 6" />
    </>
  ),
  archived: (
    <>
      <path d="M3 4h18v4H3zM5 8v12h14V8" />
      <path d="M10 12h4" />
    </>
  ),
};

export function StatePill({
  tone,
  children,
  className = "",
}: {
  tone: StatePillTone;
  children: ReactNode;
  className?: string;
}) {
  const token = TONE_TOKEN[tone];
  return (
    <span
      className={`status-badge ${className}`}
      style={{
        backgroundColor: `var(--status-${token}-bg)`,
        color: `var(--status-${token}-fg)`,
        borderColor: "var(--status-border)",
      }}
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        style={{ flex: "none" }}
      >
        {TONE_ICON[tone]}
      </svg>
      <span>{children}</span>
    </span>
  );
}
