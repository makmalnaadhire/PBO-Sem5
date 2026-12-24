import { apiRequest } from "./api";
import type {
  DirectoryInstitutionSummary,
  InstitutionDetailResponse,
  PublishedReportResponse,
  UpvoteResponse,
} from "./types";

export async function fetchDirectory(
  keyword: string,
): Promise<DirectoryInstitutionSummary[]> {
  const params = new URLSearchParams();
  if (keyword.trim()) {
    params.set("q", keyword.trim());
  }
  const queryString = params.toString();
  const data = await apiRequest<{ institutions: DirectoryInstitutionSummary[] }>(
    `/directory/institutions${queryString ? `?${queryString}` : ""}`,
  );
  return data.institutions;
}

export async function fetchInstitutionDetail(
  slug: string,
): Promise<InstitutionDetailResponse> {
  return apiRequest<InstitutionDetailResponse>(
    `/directory/institutions/${encodeURIComponent(slug)}`,
  );
}

export async function toggleReportUpvote(reportId: string): Promise<UpvoteResponse> {
  return apiRequest<UpvoteResponse>(
    `/reports/${encodeURIComponent(reportId)}/upvote`,
    { method: "POST" },
  );
}

export async function fetchPublishedReport(
  reportId: string,
): Promise<PublishedReportResponse> {
  return apiRequest<PublishedReportResponse>(
    `/reports/published/${encodeURIComponent(reportId)}`,
  );
}
