import type { TemplateStatus } from "./types";

export const TEMPLATE_STATUS_LABEL: Record<TemplateStatus, string> = {
  active: "Aktif",
  draft: "Draft",
  archived: "Arsip",
};

export function formatWeight(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 4,
  }).format(value);
}

export function formatWeightInput(value: number): string {
  return String(value);
}
