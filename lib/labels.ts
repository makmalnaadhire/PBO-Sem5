import type { Compliance, ResponseValue } from "./scoring";

export type InstitutionType = "sekolah" | "kampus" | "pelatihan" | "layanan_publik";

export const INSTITUTION_TYPES: InstitutionType[] = ["sekolah", "kampus", "pelatihan", "layanan_publik"];
export const COMPLIANCE_VALUES: Compliance[] = ["patuh", "perlu_perbaikan", "kritis"];

// Tahap 1 wizard audit adalah Setup (tanpa indikator); zona checklist hanya boleh di tahap 2–4.
// Dipakai validasi server, form admin, dan wizard agar ketiganya selalu selaras.
export const ZONE_STAGES = [2, 3, 4] as const;
export const MIN_ZONE_STAGE = ZONE_STAGES[0];
export const MAX_ZONE_STAGE = ZONE_STAGES[ZONE_STAGES.length - 1];

export const TYPE_LABEL: Record<InstitutionType, string> = {
  sekolah: "Gedung Utama & Fakultas",
  kampus: "Fakultas",
  pelatihan: "Gedung Serbaguna & Akademik",
  layanan_publik: "Layanan Kampus",
};

export const TYPE_LABEL_EN: Record<InstitutionType, string> = {
  sekolah: "Main Building & Faculty",
  kampus: "Faculty Building",
  pelatihan: "Multipurpose & Academic Building",
  layanan_publik: "Campus Service Building",
};

export const COMPLIANCE_LABEL: Record<Compliance, string> = {
  patuh: "Patuh",
  perlu_perbaikan: "Perlu Perbaikan",
  kritis: "Kritis",
};

export const COMPLIANCE_LABEL_EN: Record<Compliance, string> = {
  patuh: "Compliant",
  perlu_perbaikan: "Needs Improvement",
  kritis: "Critical",
};

export const COMPLIANCE_CLASS: Record<Compliance, string> = {
  patuh: "border-status-memenuhi-border bg-status-memenuhi-bg text-status-memenuhi",
  perlu_perbaikan: "border-status-sebagian-border bg-status-sebagian-bg text-status-sebagian",
  kritis: "border-status-gagal-border bg-status-gagal-bg text-status-gagal",
};

export const COMPLIANCE_BAR: Record<Compliance, string> = {
  patuh: "bg-status-memenuhi-solid",
  perlu_perbaikan: "bg-status-sebagian-solid",
  kritis: "bg-danger",
};

export const RESPONSE_LABEL: Record<ResponseValue, string> = {
  memenuhi: "Memenuhi",
  sebagian: "Sebagian",
  tidak_memenuhi: "Tidak memenuhi",
  na: "Tidak berlaku",
};

export const RESPONSE_LABEL_EN: Record<ResponseValue, string> = {
  memenuhi: "Meets standard",
  sebagian: "Partially meets",
  tidak_memenuhi: "Does not meet",
  na: "Not applicable",
};

export const RESPONSE_CLASS: Record<ResponseValue, string> = {
  memenuhi: "border-status-memenuhi-border bg-status-memenuhi-bg text-status-memenuhi",
  sebagian: "border-status-sebagian-border bg-status-sebagian-bg text-status-sebagian",
  tidak_memenuhi: "border-status-gagal-border bg-status-gagal-bg text-status-gagal",
  na: "border-status-na-border bg-status-na-bg text-status-na",
};

export const REPORT_STATUS_LABEL: Record<string, string> = {
  menunggu: "Menunggu Tinjauan",
  ditinjau: "Ditinjau Auditor",
  terjadwal: "Masuk Jadwal Audit",
  selesai: "Selesai",
  ditolak: "Ditolak",
  arsip: "Diarsipkan",
};

export const REPORT_STATUS_LABEL_EN: Record<string, string> = {
  menunggu: "Pending Review",
  ditinjau: "Reviewed by Auditor",
  terjadwal: "Scheduled for Audit",
  selesai: "Completed",
  ditolak: "Rejected",
  arsip: "Archived",
};

// Gaya badge status laporan (token yang sama dengan status audit).
export const REPORT_STATUS_CLASS: Record<string, string> = {
  menunggu: "border-status-belum-border bg-status-belum-bg text-status-belum",
  ditinjau: "border-brand-ink bg-brand-soft text-brand-ink",
  terjadwal: "border-status-na-border bg-status-na-bg text-status-na",
  selesai: "border-status-memenuhi-border bg-status-memenuhi-bg text-status-memenuhi",
  ditolak: "border-status-gagal-border bg-status-gagal-bg text-status-gagal",
  arsip: "border-border-strong bg-surface-muted text-text-muted",
};

export function formatDate(date: Date | null | undefined, language: "id" | "en" = "id") {
  if (!date) return "-";
  return new Intl.DateTimeFormat(language === "en" ? "en-US" : "id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Makassar" }).format(date);
}

export function formatScore(score: number) {
  return Number.isInteger(score) ? String(score) : score.toFixed(1);
}
