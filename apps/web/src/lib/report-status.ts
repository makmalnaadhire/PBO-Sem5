import type { ReportStatus } from "./types";

export const REPORT_STATUS_LABEL: Record<ReportStatus, string> = {
  submitted: "Terkirim",
  assigned: "Ditugaskan",
  in_review: "Tinjau bukti",
  in_audit: "Audit berjalan",
  pending_monitor: "Menunggu monitor",
  revision_required: "Perlu revisi",
  published: "Terbit",
  rejected: "Ditolak",
  archived: "Arsip",
};

export const REPORT_STATUS_ORDER: ReportStatus[] = [
  "submitted",
  "assigned",
  "in_review",
  "in_audit",
  "pending_monitor",
  "revision_required",
  "published",
  "rejected",
  "archived",
];

export function reportStatusLabel(status: ReportStatus): string {
  return REPORT_STATUS_LABEL[status] ?? status;
}
