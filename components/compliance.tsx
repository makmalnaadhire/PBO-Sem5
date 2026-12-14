"use client";

import {
  COMPLIANCE_BAR,
  COMPLIANCE_CLASS,
  COMPLIANCE_LABEL,
  COMPLIANCE_LABEL_EN,
  formatScore,
  REPORT_STATUS_CLASS,
  REPORT_STATUS_LABEL,
  REPORT_STATUS_LABEL_EN,
  RESPONSE_CLASS,
  RESPONSE_LABEL,
  RESPONSE_LABEL_EN,
} from "@/lib/labels";
import { complianceFor, type Compliance, type ResponseValue } from "@/lib/scoring";
import { pickLanguage, type Bilingual } from "@/lib/localization";
import { Icon, type IconName } from "./icons";
import { T, useUiPreferences } from "./ui-preferences";

// Bentuk ikon berbeda per status, sehingga status terbaca tanpa bergantung pada warna.
// Label teks selalu menyertai ikon; ikon sendiri disembunyikan dari pembaca layar.
const STATUS_ICON: Record<BuildingStatus, IconName> = { patuh: "checkCircle", perlu_perbaikan: "warning", kritis: "cancel", belum: "schedule" };
export const RESPONSE_ICON: Record<ResponseValue, IconName> = { memenuhi: "checkCircle", sebagian: "warning", tidak_memenuhi: "cancel", na: "notApplicable" };
export const REPORT_ICON: Record<string, IconName> = { menunggu: "schedule", ditinjau: "visibility", terjadwal: "event", selesai: "checkCircle", ditolak: "cancel", arsip: "archive" };

export function StatusIcon({ status }: { status: BuildingStatus }) {
  return <Icon name={STATUS_ICON[status]} />;
}

const badgeBase = "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-pill border px-2.5 py-1 text-xs font-bold";

export type BuildingStatus = Compliance | "belum";

const BUILDING_CLASS: Record<BuildingStatus, string> = {
  ...COMPLIANCE_CLASS,
  belum: "border-status-belum-border bg-status-belum-bg text-status-belum",
};
const BUILDING_LABEL: Record<BuildingStatus, Bilingual> = {
  patuh: { id: COMPLIANCE_LABEL.patuh, en: COMPLIANCE_LABEL_EN.patuh },
  perlu_perbaikan: { id: COMPLIANCE_LABEL.perlu_perbaikan, en: COMPLIANCE_LABEL_EN.perlu_perbaikan },
  kritis: { id: COMPLIANCE_LABEL.kritis, en: COMPLIANCE_LABEL_EN.kritis },
  belum: { id: "Belum Diaudit", en: "Not Yet Audited" },
};

type StatusBadgeProps =
  | { kind: "gedung"; status: BuildingStatus }
  | { kind: "jawaban"; status: ResponseValue }
  | { kind: "laporan"; status: string }
  | { kind: "audit"; status: "draft" | "published" };

/**
 * Satu badge untuk semua status: gedung (4), jawaban indikator (4), laporan publik (6),
 * dan sesi audit (draft/terbit). Selalu ikon + teks; warna dari token status.
 * Badge statis: sengaja tanpa role="status".
 */
export function StatusBadge(props: StatusBadgeProps) {
  let icon: IconName;
  let cls: string;
  let label: Bilingual;
  switch (props.kind) {
    case "gedung":
      icon = STATUS_ICON[props.status];
      cls = BUILDING_CLASS[props.status];
      label = BUILDING_LABEL[props.status];
      break;
    case "jawaban":
      icon = RESPONSE_ICON[props.status];
      cls = RESPONSE_CLASS[props.status];
      label = { id: RESPONSE_LABEL[props.status], en: RESPONSE_LABEL_EN[props.status] };
      break;
    case "laporan":
      icon = REPORT_ICON[props.status] ?? "notApplicable";
      cls = REPORT_STATUS_CLASS[props.status] ?? REPORT_STATUS_CLASS.arsip;
      label = { id: REPORT_STATUS_LABEL[props.status] ?? props.status, en: REPORT_STATUS_LABEL_EN[props.status] ?? props.status };
      break;
    case "audit":
      icon = props.status === "published" ? "checkCircle" : "edit";
      cls = props.status === "published" ? REPORT_STATUS_CLASS.selesai : REPORT_STATUS_CLASS.menunggu;
      label = props.status === "published" ? { id: "Terbit", en: "Published" } : { id: "Draft", en: "Draft" };
      break;
  }
  return (
    <span className={`${badgeBase} ${cls}`}>
      <Icon name={icon} />
      <T id={label.id} en={label.en} />
    </span>
  );
}

// Pembungkus lama: halaman lain dipindahkan ke <StatusBadge> secara bertahap.
export function ResponseBadge({ status }: { status: ResponseValue }) {
  return <StatusBadge kind="jawaban" status={status} />;
}

export function AuditStatusBadge({ published }: { published: boolean }) {
  return <StatusBadge kind="audit" status={published ? "published" : "draft"} />;
}

export function ReportStatusBadge({ status }: { status: string }) {
  return <StatusBadge kind="laporan" status={status} />;
}

export function ComplianceBadge({ status, audited = true }: { status: Compliance; audited?: boolean }) {
  return <StatusBadge kind="gedung" status={audited ? status : "belum"} />;
}

export function ScoreBar({ score, label }: { score: number; label: Bilingual }) {
  const { language } = useUiPreferences();
  const status = complianceFor(score);
  return (
    <div
      role="progressbar"
      aria-label={pickLanguage(label, language)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(score)}
      aria-valuetext={`${formatScore(score)} ${language === "en" ? "out of" : "dari"} 100`}
      className="h-2.5 w-full overflow-hidden rounded-pill bg-meter-track"
    >
      <div className={`h-full ${COMPLIANCE_BAR[status]}`} style={{ width: `${Math.min(100, Math.max(0, score))}%` }} />
    </div>
  );
}
