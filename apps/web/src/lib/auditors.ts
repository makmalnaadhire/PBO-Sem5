import { apiRequest } from "./api";
import type {
  AdminAuditor,
  AdminAuditorsResponse,
  VerifyAuditorInput,
  VerifyAuditorResponse,
} from "./types";

export type AuditorStatusFilter = "pending" | "active" | "rejected" | "all";

export async function fetchAdminAuditors(
  status: AuditorStatusFilter,
): Promise<AdminAuditor[]> {
  const query = status === "all" ? "all" : status;
  const data = await apiRequest<AdminAuditorsResponse>(
    `/admin/auditors?status=${encodeURIComponent(query)}`,
  );
  return data.auditors;
}

export async function verifyAuditor(
  userId: string,
  input: VerifyAuditorInput,
): Promise<AdminAuditor> {
  const data = await apiRequest<VerifyAuditorResponse>(
    `/admin/auditors/${encodeURIComponent(userId)}/verification`,
    { method: "PATCH", body: input },
  );
  return data.auditor;
}
