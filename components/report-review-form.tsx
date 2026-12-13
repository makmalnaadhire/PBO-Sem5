"use client";

import { useActionState, useState } from "react";
import { updatePublicReportReview, type AuditActionState } from "@/app/actions/audits";
import { Msg, T, useUiPreferences } from "@/components/ui-preferences";

const initialState: AuditActionState = {};

export function ReportReviewForm({ reportId, currentStatus }: { reportId: number; currentStatus: string }) {
  const [state, action, pending] = useActionState(updatePublicReportReview, initialState);
  const { language } = useUiPreferences();
  const [status, setStatus] = useState(currentStatus === "menunggu" ? "ditinjau" : currentStatus);

  return (
    <form action={action} className="mt-4 rounded border border-gray-300 bg-gray-50 p-3">
      <input type="hidden" name="reportId" value={reportId} />
      <label htmlFor={`review-status-${reportId}`} className="block text-sm font-semibold"><T id="Tindakan peninjauan" en="Review action" /></label>
      <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_auto]">
        <select id={`review-status-${reportId}`} name="status" value={status} onChange={(event) => setStatus(event.target.value)} className="rounded border border-gray-500 bg-white px-3 py-2 text-sm">
          <option value="ditinjau">{language === "en" ? "Mark as Reviewed" : "Tandai Ditinjau Auditor"}</option>
          <option value="terjadwal">{language === "en" ? "Schedule Audit" : "Masukkan Jadwal Audit"}</option>
          <option value="ditolak">{language === "en" ? "Reject Report" : "Tolak Laporan"}</option>
        </select>
        <button type="submit" disabled={pending} className="rounded bg-blue-800 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900 disabled:opacity-60">
          {pending ? (language === "en" ? "Saving..." : "Menyimpan...") : <T id="Simpan Status" en="Save Status" />}
        </button>
      </div>
      {status === "ditolak" && (
        <div className="mt-3">
          <label htmlFor={`review-reason-${reportId}`} className="block text-sm font-semibold"><T id="Alasan penolakan (wajib)" en="Rejection reason (required)" /></label>
          <textarea id={`review-reason-${reportId}`} name="reason" required minLength={3} maxLength={1000} rows={3} className="mt-1 w-full rounded border border-gray-500 bg-white px-3 py-2 text-sm" />
        </div>
      )}
      {state.error && <p role="alert" className="mt-2 text-sm text-red-800"><Msg text={state.error} /></p>}
      {state.fieldErrors?.reason && <p role="alert" className="mt-2 text-sm text-red-800"><Msg text={state.fieldErrors.reason} /></p>}
      {state.success && <p role="status" className="mt-2 text-sm font-semibold text-green-900"><Msg text={state.success} /></p>}
    </form>
  );
}
