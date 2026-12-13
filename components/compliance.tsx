"use client";

import { COMPLIANCE_BAR, COMPLIANCE_CLASS, COMPLIANCE_LABEL, COMPLIANCE_LABEL_EN, formatScore } from "@/lib/labels";
import { complianceFor, type Compliance } from "@/lib/scoring";
import { T } from "./ui-preferences";

export function ComplianceBadge({ status, audited = true }: { status: Compliance; audited?: boolean }) {
  return (
    <span
      className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-bold ${audited ? COMPLIANCE_CLASS[status] : "border-gray-500 bg-gray-100 text-gray-800"}`}
    >
      {audited ? <T id={COMPLIANCE_LABEL[status]} en={COMPLIANCE_LABEL_EN[status]} /> : <T id="Belum Diaudit" en="Not Yet Audited" />}
    </span>
  );
}

export function ScoreBar({ score, label }: { score: number; label: string }) {
  const status = complianceFor(score);
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(score)}
      aria-valuetext={`${formatScore(score)} dari 100`}
      className="h-2.5 w-full overflow-hidden rounded-full bg-gray-200"
    >
      <div className={`h-full ${COMPLIANCE_BAR[status]}`} style={{ width: `${Math.min(100, Math.max(0, score))}%` }} />
    </div>
  );
}
