import { apiRequest } from "./api";
import type { AuditLogListResponse } from "./types";

export interface AuditLogQuery {
  page: number;
  pageSize?: number;
  action?: string;
  from?: string;
  to?: string;
}

export async function fetchAuditLogs(
  query: AuditLogQuery,
): Promise<AuditLogListResponse> {
  const params = new URLSearchParams();
  params.set("page", String(query.page));
  if (query.pageSize) {
    params.set("pageSize", String(query.pageSize));
  }
  if (query.action) {
    params.set("action", query.action);
  }
  if (query.from) {
    params.set("from", query.from);
  }
  if (query.to) {
    params.set("to", query.to);
  }
  return apiRequest<AuditLogListResponse>(
    `/audit-logs?${params.toString()}`,
  );
}
