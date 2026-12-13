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
  patuh: "border-green-800 bg-green-100 text-green-900",
  perlu_perbaikan: "border-amber-800 bg-amber-100 text-amber-950",
  kritis: "border-red-800 bg-red-100 text-red-900",
};

export const COMPLIANCE_BAR: Record<Compliance, string> = {
  patuh: "bg-green-700",
  perlu_perbaikan: "bg-amber-600",
  kritis: "bg-red-700",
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
  memenuhi: "border-green-800 bg-green-100 text-green-900",
  sebagian: "border-amber-800 bg-amber-100 text-amber-950",
  tidak_memenuhi: "border-red-800 bg-red-100 text-red-900",
  na: "border-gray-600 bg-gray-100 text-gray-800",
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

export function formatDate(date: Date | null | undefined, language: "id" | "en" = "id") {
  if (!date) return "-";
  return new Intl.DateTimeFormat(language === "en" ? "en-US" : "id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Makassar" }).format(date);
}

export function formatScore(score: number) {
  return Number.isInteger(score) ? String(score) : score.toFixed(1);
}
