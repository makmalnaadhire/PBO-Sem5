"use client";

import { useActionState, useState } from "react";
import { updatePublicReportReview, type AuditActionState } from "@/app/actions/audits";
import { Icon } from "@/components/icons";
import { Msg, T } from "@/components/ui-preferences";

const initialState: AuditActionState = {};

export function ReportReviewForm({ reportId, currentStatus }: { reportId: number; currentStatus: string }) {
  const [state, action, pending] = useActionState(updatePublicReportReview, initialState);
  const [status, setStatus] = useState(currentStatus === "menunggu" ? "ditinjau" : currentStatus);

  return (
    <form action={action} className="mt-4 rounded-control border border-border bg-surface-muted p-4">
      <input type="hidden" name="reportId" value={reportId} />
      <label htmlFor={`review-status-${reportId}`} className="block text-sm font-semibold"><T id="Tindakan peninjauan" en="Review action" /></label>
      <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_auto]">
        <select id={`review-status-${reportId}`} name="status" value={status} onChange={(event) => setStatus(event.target.value)} className="min-h-11 rounded-control border border-border-strong bg-surface px-3 text-sm">
          <option value="ditinjau"><T id="Tandai Ditinjau Auditor" en="Mark as Reviewed" /></option>
          <option value="terjadwal"><T id="Masukkan Jadwal Audit" en="Schedule Audit" /></option>
          <option value="ditolak"><T id="Tolak Laporan" en="Reject Report" /></option>
        </select>
        <button type="submit" disabled={pending} className="inline-flex min-h-11 items-center justify-center rounded-control bg-brand px-4 text-sm font-semibold text-on-brand hover:bg-brand-hover disabled:opacity-60">
          {pending ? <T id="Menyimpan..." en="Saving..." /> : <T id="Simpan Status" en="Save Status" />}
        </button>
      </div>
      {status === "ditolak" && (
        <div className="mt-3">
          <label htmlFor={`review-reason-${reportId}`} className="block text-sm font-semibold"><T id="Alasan penolakan (wajib)" en="Rejection reason (required)" /></label>
          <textarea id={`review-reason-${reportId}`} name="reason" required minLength={3} maxLength={1000} rows={3} className="mt-1 min-h-11 w-full rounded-control border border-border-strong bg-surface px-3 py-2 text-sm" />
        </div>
      )}
      {state.error && <p role="alert" className="mt-3 flex items-start gap-1.5 text-sm font-medium text-danger"><Icon name="warning" className="mt-0.5 size-4" /><Msg text={state.error} /></p>}
      {state.fieldErrors?.reason && <p role="alert" className="mt-3 flex items-start gap-1.5 text-sm font-medium text-danger"><Icon name="warning" className="mt-0.5 size-4" /><Msg text={state.fieldErrors.reason} /></p>}
      {state.success && <p role="status" className="mt-3 flex items-start gap-1.5 text-sm font-semibold text-status-memenuhi"><Icon name="checkCircle" className="mt-0.5 size-4" /><Msg text={state.success} /></p>}
    </form>
  );
}
