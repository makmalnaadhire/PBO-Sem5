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

/** Arti status untuk pelapor, tanpa istilah internal alur audit. */
export const REPORT_STATUS_MEANING: Record<ReportStatus, string> = {
  submitted: "Menunggu admin menunjuk auditor.",
  assigned: "Auditor sudah ditunjuk dan akan meninjau bukti Anda.",
  in_review: "Auditor sedang meninjau bukti Anda.",
  in_audit: "Auditor sedang menilai lokasi ini.",
  pending_monitor: "Penilaian selesai dan sedang diperiksa pengawas.",
  revision_required: "Auditor sedang memperbaiki hasil penilaian.",
  published: "Hasil penilaian sudah terbit.",
  rejected: "Laporan tidak dilanjutkan. Alasannya ada di detail laporan.",
  archived: "Laporan sudah diarsipkan.",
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
