import { apiRequest } from "./api";
import type {
  UserReportDetailResponse,
  UserReportsResponse,
  UserReportListItem,
} from "./types";

export async function createReport(input: {
  institutionId: string;
  description: string;
  locationDetail: string;
  photos: File[];
}): Promise<UserReportDetailResponse> {
  const body = new FormData();
  body.set("institutionId", input.institutionId);
  body.set("description", input.description);
  body.set("locationDetail", input.locationDetail);
  for (const photo of input.photos) {
    body.append("photos", photo, photo.name);
  }
  return apiRequest<UserReportDetailResponse>("/reports", {
    method: "POST",
    body,
  });
}

export async function fetchUserReports(): Promise<UserReportListItem[]> {
  const data = await apiRequest<UserReportsResponse>("/me/reports");
  return data.reports;
}

export async function fetchUserReport(
  reportId: string,
): Promise<UserReportDetailResponse> {
  return apiRequest<UserReportDetailResponse>(
    `/me/reports/${encodeURIComponent(reportId)}`,
  );
}
