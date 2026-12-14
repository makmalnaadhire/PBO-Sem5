"use client";

import { useActionState, useState } from "react";
import { updatePublicReportReview, type AuditActionState } from "@/app/actions/audits";
import { REPORT_ICON } from "@/components/compliance";
import { Icon } from "@/components/icons";
import { Msg, T } from "@/components/ui-preferences";
import { REPORT_STATUS_CLASS } from "@/lib/labels";

const initialState: AuditActionState = {};

// Transisi yang diterima server (updatePublicReportReview): menunggu/ditinjau/terjadwal → ditinjau/terjadwal/ditolak.
// "Selesai" terjadi otomatis saat audit tertaut dipublikasikan; "Diarsipkan" lewat moderasi admin.
const ACTIONS = [
  { value: "ditinjau", id: "Tandai Ditinjau", en: "Mark as Reviewed" },
  { value: "terjadwal", id: "Masukkan Jadwal Audit", en: "Schedule Audit" },
  { value: "ditolak", id: "Tolak Laporan", en: "Reject Report" },
] as const;

export function ReportReviewForm({ reportId, currentStatus }: { reportId: number; currentStatus: string }) {
  const [state, action, pending] = useActionState(updatePublicReportReview, initialState);
  const [status, setStatus] = useState(currentStatus === "menunggu" ? "ditinjau" : currentStatus);

  return (
    <form action={action} className="rounded-control border border-border bg-surface-muted p-4">
      <input type="hidden" name="reportId" value={reportId} />
      <fieldset>
        <legend className="text-base font-semibold"><T id="Tindakan peninjauan" en="Review action" /></legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {ACTIONS.map((item) => (
            <label
              key={item.value}
              className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-control border px-3 py-2 text-base font-semibold ${status === item.value ? REPORT_STATUS_CLASS[item.value] + " border-2" : "border-outline bg-surface text-text hover:bg-brand-soft"}`}
            >
              <input
                type="radio"
                name="status"
                value={item.value}
                checked={status === item.value}
                onChange={() => setStatus(item.value)}
                className="size-5 shrink-0 accent-brand-ink"
              />
              <Icon name={REPORT_ICON[item.value]} className="size-5 shrink-0" />
              <T id={item.id} en={item.en} />
            </label>
          ))}
        </div>
      </fieldset>
      {status === "ditolak" && (
        <div className="mt-3">
          <label htmlFor={`review-reason-${reportId}`} className="block text-base font-semibold"><T id="Alasan penolakan (wajib)" en="Rejection reason (required)" /></label>
          <textarea id={`review-reason-${reportId}`} name="reason" required minLength={3} maxLength={1000} rows={3} className="mt-1.5 min-h-11 w-full rounded-control border border-outline bg-surface px-3 py-2 text-base" />
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-base text-text-muted">
          <T id="Status Selesai diberikan otomatis saat audit tertaut dipublikasikan." en="Completed is set automatically when the linked audit is published." />
        </p>
        <button type="submit" disabled={pending} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-control bg-brand px-4 text-base font-semibold text-on-brand hover:bg-brand-hover disabled:opacity-60">
          <Icon name="check" className="size-5" />
          {pending ? <T id="Menyimpan..." en="Saving..." /> : <T id="Simpan Status" en="Save Status" />}
        </button>
      </div>
      {state.error && <p role="alert" className="mt-3 flex items-start gap-1.5 text-base font-medium text-danger"><Icon name="warning" className="mt-0.5 size-5" /><Msg text={state.error} /></p>}
      {state.fieldErrors?.reason && <p role="alert" className="mt-3 flex items-start gap-1.5 text-base font-medium text-danger"><Icon name="warning" className="mt-0.5 size-5" /><Msg text={state.fieldErrors.reason} /></p>}
      {state.success && <p role="status" className="mt-3 flex items-start gap-1.5 text-base font-semibold text-status-memenuhi"><Icon name="checkCircle" className="mt-0.5 size-5" /><Msg text={state.success} /></p>}
    </form>
  );
}
