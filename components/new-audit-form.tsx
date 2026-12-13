"use client";

import { useActionState, useMemo, useState } from "react";
import { createAuditDraft, type AuditActionState } from "@/app/actions/audits";
import { LocalizedText, Msg, T, useUiPreferences } from "@/components/ui-preferences";
import { localizeCampusText } from "@/lib/localization";

type ReportOption = { id: number; institutionId: number; title: string; institution: string; zone: string; location: string; confirmations: number };
const initialState: AuditActionState = {};

export function NewAuditForm({
  institutions,
  reports,
}: {
  institutions: { id: number; name: string; location: string }[];
  reports: ReportOption[];
}) {
  const [state, action, pending] = useActionState(createAuditDraft, initialState);
  const { language } = useUiPreferences();
  const [institutionId, setInstitutionId] = useState("");
  const availableReports = useMemo(() => reports.filter((report) => String(report.institutionId) === institutionId), [reports, institutionId]);

  return (
    <form action={action} className="mt-6 space-y-5 rounded-lg border border-gray-300 bg-white p-5 shadow-sm">
      <div>
        <label htmlFor="audit-institution" className="block text-sm font-semibold"><T id="Gedung kampus" en="Campus building" /></label>
        <select id="audit-institution" name="institutionId" value={institutionId} onChange={(event) => setInstitutionId(event.target.value)} required className="mt-1 w-full rounded border border-gray-500 bg-white px-3 py-2">
          <option value=""><T id="Pilih gedung kampus" en="Choose a campus building" /></option>
          {institutions.map((institution) => <option key={institution.id} value={institution.id}>{institution.name} · {localizeCampusText(institution.location, language)}</option>)}
        </select>
        {state.fieldErrors?.institutionId && <p className="mt-1 text-sm text-red-800"><Msg text={state.fieldErrors.institutionId} /></p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="audit-area" className="block text-sm font-semibold"><T id="Cakupan area/gedung" en="Area/building scope" /></label>
          <input id="audit-area" name="area" required minLength={3} maxLength={150} placeholder={language === "en" ? "Example: Main building and parking area" : "Contoh: Gedung utama dan area parkir"} className="mt-1 w-full rounded border border-gray-500 bg-white px-3 py-2" />
          {state.fieldErrors?.area && <p className="mt-1 text-sm text-red-800"><Msg text={state.fieldErrors.area} /></p>}
        </div>
        <div>
          <label htmlFor="audit-period" className="block text-sm font-semibold"><T id="Periode audit" en="Audit period" /></label>
          <input id="audit-period" name="period" required maxLength={50} defaultValue={`${new Date().getFullYear()}-S1`} placeholder={language === "en" ? "Example: 2026-S1" : "Contoh: 2026-S1"} className="mt-1 w-full rounded border border-gray-500 bg-white px-3 py-2" />
          {state.fieldErrors?.period && <p className="mt-1 text-sm text-red-800"><Msg text={state.fieldErrors.period} /></p>}
        </div>
      </div>
      <fieldset>
        <legend className="text-sm font-semibold"><T id="Tautkan laporan publik (opsional)" en="Link public reports (optional)" /></legend>
        {institutionId && availableReports.length ? (
          <ul className="mt-2 space-y-2">
            {availableReports.map((report) => (
              <li key={report.id}>
                <label className="flex items-start gap-2 rounded border border-gray-300 p-3 text-sm">
                  <input type="checkbox" name="reportIds" value={report.id} className="mt-0.5 size-4" />
                  <span><span className="font-semibold">{report.title}</span><br /><span className="text-gray-700"><LocalizedText text={report.zone} /> · <LocalizedText text={report.location} /> · {report.confirmations} <T id="konfirmasi" en="confirmations" /></span></span>
                </label>
              </li>
            ))}
          </ul>
        ) : <p className="mt-2 text-sm text-gray-600">{institutionId ? (language === "en" ? "No open reports for this building." : "Tidak ada laporan terbuka untuk gedung ini.") : (language === "en" ? "Choose a building to see reports that can be linked." : "Pilih gedung untuk melihat laporan yang dapat ditautkan.")}</p>}
      </fieldset>
      {state.error && <p role="alert" className="text-sm font-semibold text-red-800"><Msg text={state.error} /></p>}
      <button type="submit" disabled={pending} className="rounded bg-blue-800 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900 disabled:opacity-60">
        {pending ? (language === "en" ? "Creating draft..." : "Membuat draft...") : (language === "en" ? "Start Audit · Save Draft" : "Mulai Audit · Simpan Draft")}
      </button>
    </form>
  );
}
