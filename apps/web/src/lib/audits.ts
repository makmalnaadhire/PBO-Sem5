import { apiRequest } from "./api";
import type {
  AdminAuditsOverview,
  AssignAuditResponse,
  AuditorTaskDetailResponse,
  AuditorTaskSummary,
  AuditorTasksResponse,
} from "./types";

export async function fetchAdminAudits(): Promise<AdminAuditsOverview> {
  return apiRequest<AdminAuditsOverview>("/admin/audits");
}

export async function assignAudit(input: {
  reportId: string;
  leadAuditorId: string;
  monitorAuditorId: string | null;
}): Promise<AssignAuditResponse> {
  return apiRequest<AssignAuditResponse>("/admin/audits/assign", {
    method: "POST",
    body: input,
  });
}

export async function fetchAuditorTasks(): Promise<AuditorTaskSummary[]> {
  const data = await apiRequest<AuditorTasksResponse>("/auditor/tasks");
  return data.tasks;
}

export async function fetchAuditorTask(
  taskId: string,
): Promise<AuditorTaskDetailResponse> {
  return apiRequest<AuditorTaskDetailResponse>(
    `/auditor/tasks/${encodeURIComponent(taskId)}`,
  );
}

export async function reviewAuditorTask(
  taskId: string,
  input: { action: "start" | "accept" | "reject"; reason?: string },
): Promise<{ status: string }> {
  return apiRequest<{ status: string }>(
    `/auditor/tasks/${encodeURIComponent(taskId)}/review`,
    { method: "POST", body: input },
  );
}

export async function saveAuditorStage(
  taskId: string,
  stage: number,
  entries: Array<{
    indicatorId: string;
    valueNumeric: number;
    finding?: string;
  }>,
): Promise<{ stage: { stage: number; reportStatus: string } }> {
  return apiRequest<{ stage: { stage: number; reportStatus: string } }>(
    `/auditor/tasks/${encodeURIComponent(taskId)}/stages/${stage}`,
    { method: "PUT", body: { entries } },
  );
}

export async function publishAuditorTask(
  taskId: string,
): Promise<{
  status: string;
  scoreSnapshot?: { id: string; totalScore: number };
}> {
  return apiRequest<{
    status: string;
    scoreSnapshot?: { id: string; totalScore: number };
  }>(`/auditor/tasks/${encodeURIComponent(taskId)}/publish`, {
    method: "POST",
  });
}

export async function resubmitAuditorTask(
  taskId: string,
): Promise<{ status: string }> {
  return apiRequest<{ status: string }>(
    `/auditor/tasks/${encodeURIComponent(taskId)}/resubmit`,
    { method: "POST" },
  );
}

export async function addAuditorMonitorNote(
  taskId: string,
  note: string,
): Promise<{ note: { id: string } }> {
  return apiRequest<{ note: { id: string } }>(
    `/auditor/tasks/${encodeURIComponent(taskId)}/notes`,
    { method: "POST", body: { note } },
  );
}

export async function decideAuditorMonitor(
  taskId: string,
  input: { decision: "approve" | "reject"; reason?: string },
): Promise<{ status: string; scoreSnapshot?: { totalScore: number } }> {
  return apiRequest<{
    status: string;
    scoreSnapshot?: { totalScore: number };
  }>(`/auditor/tasks/${encodeURIComponent(taskId)}/monitor-decision`, {
    method: "POST",
    body: input,
  });
}
