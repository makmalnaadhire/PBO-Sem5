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
import { T, useUiPreferences } from "./ui-preferences";

// Bentuk ikon berbeda per status, sehingga status terbaca tanpa bergantung pada warna.
// Label teks selalu menyertai ikon; ikon sendiri disembunyikan dari pembaca layar.
const ICON = {
  check: "m4 8.5 2.5 2.5L12 5.5",
  warning: "M8 2.5 14 13H2L8 2.5ZM8 6.5v3M8 11.2v.1",
  cross: "m4.5 4.5 7 7M11.5 4.5l-7 7",
  clock: "M8 2.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11ZM8 5v3.2l2 1.3",
  dash: "M4.5 8h7",
  eye: "M1.8 8S4 3.8 8 3.8 14.2 8 14.2 8 12 12.2 8 12.2 1.8 8 1.8 8ZM8 6.3a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4Z",
  calendar: "M3 4h10v9.5H3zM3 7h10M5.5 2.5v3M10.5 2.5v3",
  archive: "M2.5 3.5h11v3h-11zM3.5 6.5v6.5h9V6.5M6.5 9h3",
  pencil: "M10.5 3 13 5.5 6 12.5H3.5V10L10.5 3Z",
  back: "M10 3.5 5.5 8l4.5 4.5",
} as const;
type IconName = keyof typeof ICON;

const STATUS_ICON: Record<Compliance | "belum", IconName> = { patuh: "check", perlu_perbaikan: "warning", kritis: "cross", belum: "clock" };
const RESPONSE_ICON: Record<ResponseValue, IconName> = { memenuhi: "check", sebagian: "warning", tidak_memenuhi: "cross", na: "dash" };
const REPORT_ICON: Record<string, IconName> = { menunggu: "clock", ditinjau: "eye", terjadwal: "calendar", selesai: "check", ditolak: "cross", arsip: "archive" };

export function Icon({ name, className = "size-3.5" }: { name: IconName; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className={`${className} shrink-0`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={ICON[name]} />
    </svg>
  );
}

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
      <Icon name={published ? "check" : "pencil"} />
      {published ? <T id="Terbit" en="Published" /> : <T id="Draft" en="Draft" />}
    </span>
  );
}

/** Status laporan publik (menunggu, ditinjau, terjadwal, selesai, ditolak, arsip). */
export function ReportStatusBadge({ status }: { status: string }) {
  return (
    <span className={`${badgeBase} ${REPORT_STATUS_CLASS[status] ?? REPORT_STATUS_CLASS.arsip}`}>
      <Icon name={REPORT_ICON[status] ?? "dash"} />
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
