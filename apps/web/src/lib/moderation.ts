import { apiRequest } from "./api";
import type {
  ArchiveReportResponse,
  ModerationReport,
  ReportStatus,
} from "./types";

export async function fetchModerationReports(): Promise<ModerationReport[]> {
  const data = await apiRequest<{ reports: ModerationReport[] }>(
    "/admin/moderation/reports",
  );
  return data.reports;
}

export async function fetchReportStatusCounts(): Promise<
  Record<ReportStatus, number>
> {
  const data = await apiRequest<{ counts: Record<ReportStatus, number> }>(
    "/admin/moderation/status-counts",
  );
  return data.counts;
}

export async function archiveModerationReport(
  id: string,
  reason: string,
): Promise<ArchiveReportResponse> {
  return apiRequest<ArchiveReportResponse>(
    `/admin/moderation/reports/${encodeURIComponent(id)}/archive`,
    { method: "POST", body: { reason } },
  );
}
