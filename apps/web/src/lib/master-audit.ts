import { apiRequest } from "./api";
import type {
  IndicatorAdmin,
  IndicatorInput,
  MasterAuditOverview,
  SaveChecklistDraftInput,
  TemplateVersionDetail,
  ZoneAdmin,
  ZoneInput,
} from "./types";

export async function fetchAdminMasterAudit(): Promise<MasterAuditOverview> {
  return apiRequest<MasterAuditOverview>("/admin/master-audit");
}

export async function createZone(input: ZoneInput): Promise<ZoneAdmin> {
  const data = await apiRequest<{ zone: ZoneAdmin }>(
    "/admin/master-audit/zones",
    { method: "POST", body: input },
  );
  return data.zone;
}

export async function updateZone(
  id: string,
  input: ZoneInput,
): Promise<ZoneAdmin> {
  const data = await apiRequest<{ zone: ZoneAdmin }>(
    `/admin/master-audit/zones/${encodeURIComponent(id)}`,
    { method: "PATCH", body: input },
  );
  return data.zone;
}

export async function createIndicator(
  zoneId: string,
  input: IndicatorInput,
): Promise<IndicatorAdmin> {
  const data = await apiRequest<{ indicator: IndicatorAdmin }>(
    `/admin/master-audit/zones/${encodeURIComponent(zoneId)}/indicators`,
    { method: "POST", body: input },
  );
  return data.indicator;
}

export async function updateIndicator(
  id: string,
  input: IndicatorInput,
): Promise<IndicatorAdmin> {
  const data = await apiRequest<{ indicator: IndicatorAdmin }>(
    `/admin/master-audit/indicators/${encodeURIComponent(id)}`,
    { method: "PATCH", body: input },
  );
  return data.indicator;
}

export async function saveChecklistDraft(
  input: SaveChecklistDraftInput,
): Promise<TemplateVersionDetail> {
  const data = await apiRequest<{ draftVersion: TemplateVersionDetail }>(
    "/admin/master-audit/draft",
    { method: "PUT", body: input },
  );
  return data.draftVersion;
}

export async function publishChecklistDraft(): Promise<TemplateVersionDetail> {
  const data = await apiRequest<{ templateVersion: TemplateVersionDetail }>(
    "/admin/master-audit/draft/publish",
    { method: "POST" },
  );
  return data.templateVersion;
}

export async function fetchAuditorMasterAudit(): Promise<TemplateVersionDetail | null> {
  const data = await apiRequest<{ template: TemplateVersionDetail | null }>(
    "/auditor/master-audit",
  );
  return data.template;
}
