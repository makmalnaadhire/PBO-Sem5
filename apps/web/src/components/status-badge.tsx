import type { ReportStatus } from "@/lib/types";
import { reportStatusLabel } from "@/lib/report-status";

const STATUS_ICON: Record<ReportStatus, string> = {
  submitted: "M22 2 11 13M22 2l-7 20-4-9-9-4z",
  assigned:
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 3a4 4 0 1 1 0 8 4 4 0 1 0 0-8M16 11l2 2 4-4",
  in_review:
    "M14 2H6v20h12V6zM10.5 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6M12.7 14.2l2.3 2.3",
  in_audit: "M9 3h6v4H9zM9 5H5v16h14V5h-4M9 12h6M9 16h6",
  pending_monitor:
    "M6 2h12M6 22h12M7 2v4l5 6 5-6V2M7 22v-4l5-6 5 6v4",
  revision_required: "M3 4v6h6M3.5 10a9 9 0 1 1-.5 5",
  published: "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20M8 12l3 3 5-6",
  rejected: "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20M9 9l6 6M15 9l-6 6",
  archived: "M3 4h18v4H3zM5 8v12h14V8M10 12h4",
};

export function StatusBadge({
  status,
  className = "",
}: {
  status: ReportStatus;
  className?: string;
}) {
  const key = status.replace(/_/g, "-");
  return (
    <span
      className={`status-badge ${className}`}
      style={{
        backgroundColor: `var(--status-${key}-bg)`,
        color: `var(--status-${key}-fg)`,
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
        <path d={STATUS_ICON[status]} />
      </svg>
      <span>{reportStatusLabel(status)}</span>
    </span>
  );
}
