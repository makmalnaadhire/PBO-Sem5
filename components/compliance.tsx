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
const STATUS_ICON: Record<Compliance | "belum", IconName> = { patuh: "checkCircle", perlu_perbaikan: "warning", kritis: "cancel", belum: "schedule" };
const RESPONSE_ICON: Record<ResponseValue, IconName> = { memenuhi: "checkCircle", sebagian: "warning", tidak_memenuhi: "cancel", na: "notApplicable" };
const REPORT_ICON: Record<string, IconName> = { menunggu: "schedule", ditinjau: "visibility", terjadwal: "event", selesai: "checkCircle", ditolak: "cancel", arsip: "archive" };

export function StatusIcon({ status }: { status: Compliance | "belum" }) {
  return <Icon name={STATUS_ICON[status]} />;
}

const badgeBase = "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-pill border px-2.5 py-1 text-xs font-bold";

/** Hasil penilaian indikator (memenuhi / sebagian / tidak memenuhi / tidak berlaku). */
export function ResponseBadge({ status }: { status: ResponseValue }) {
  return (
    <span className={`${badgeBase} ${RESPONSE_CLASS[status]}`}>
      <Icon name={RESPONSE_ICON[status]} />
      <T id={RESPONSE_LABEL[status]} en={RESPONSE_LABEL_EN[status]} />
    </span>
  );
}

/** Status sesi audit: draft (pensil) atau terbit (centang). */
export function AuditStatusBadge({ published }: { published: boolean }) {
  return (
    <span className={`${badgeBase} ${published ? REPORT_STATUS_CLASS.selesai : REPORT_STATUS_CLASS.menunggu}`}>
      <Icon name={published ? "checkCircle" : "edit"} />
      {published ? <T id="Terbit" en="Published" /> : <T id="Draft" en="Draft" />}
    </span>
  );
}

/** Status laporan publik (menunggu, ditinjau, terjadwal, selesai, ditolak, arsip). */
export function ReportStatusBadge({ status }: { status: string }) {
  return (
    <span className={`${badgeBase} ${REPORT_STATUS_CLASS[status] ?? REPORT_STATUS_CLASS.arsip}`}>
      <Icon name={REPORT_ICON[status] ?? "notApplicable"} />
      <T id={REPORT_STATUS_LABEL[status] ?? status} en={REPORT_STATUS_LABEL_EN[status] ?? status} />
    </span>
  );
}

export function ComplianceBadge({ status, audited = true }: { status: Compliance; audited?: boolean }) {
  return (
    <span
      className={`${badgeBase} ${audited ? COMPLIANCE_CLASS[status] : "border-status-belum-border bg-status-belum-bg text-status-belum"}`}
    >
      <StatusIcon status={audited ? status : "belum"} />
      {audited ? <T id={COMPLIANCE_LABEL[status]} en={COMPLIANCE_LABEL_EN[status]} /> : <T id="Belum Diaudit" en="Not Yet Audited" />}
    </span>
  );
}

export function ScoreBar({ score, label }: { score: number; label: Bilingual }) {
  const { language } = useUiPreferences();
  const status = complianceFor(score);
  return (
    <div
      role="meter"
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
