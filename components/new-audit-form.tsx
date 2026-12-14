"use client";

import { useActionState, useMemo, useState } from "react";
import { createAuditDraft, type AuditActionState } from "@/app/actions/audits";
import { Icon } from "@/components/compliance";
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
    <form action={action} className="mt-6 space-y-5 rounded-card border border-border border-t-4 border-t-brand-ink bg-surface p-card shadow-card sm:p-6">
      <div>
        <label htmlFor="audit-institution" className="block text-sm font-semibold"><T id="Gedung kampus" en="Campus building" /></label>
        <select id="audit-institution" name="institutionId" value={institutionId} onChange={(event) => setInstitutionId(event.target.value)} required className="mt-1 min-h-11 w-full rounded-control border border-border-strong bg-surface px-3 py-2">
          <option value=""><T id="Pilih gedung kampus" en="Choose a campus building" /></option>
          {institutions.map((institution) => <option key={institution.id} value={institution.id}>{institution.name} · {localizeCampusText(institution.location, language)}</option>)}
        </select>
        {state.fieldErrors?.institutionId && <p className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-danger"><Icon name="warning" className="mt-0.5 size-4" /><Msg text={state.fieldErrors.institutionId} /></p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="audit-area" className="block text-sm font-semibold"><T id="Cakupan area/gedung" en="Area/building scope" /></label>
          <input id="audit-area" name="area" required minLength={3} maxLength={150} placeholder={language === "en" ? "Example: Main building and parking area" : "Contoh: Gedung utama dan area parkir"} className="mt-1 min-h-11 w-full rounded-control border border-border-strong bg-surface px-3 py-2" />
          {state.fieldErrors?.area && <p className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-danger"><Icon name="warning" className="mt-0.5 size-4" /><Msg text={state.fieldErrors.area} /></p>}
        </div>
        <div>
          <label htmlFor="audit-period" className="block text-sm font-semibold"><T id="Periode audit" en="Audit period" /></label>
          <input id="audit-period" name="period" required maxLength={50} defaultValue={`${new Date().getFullYear()}-S1`} placeholder={language === "en" ? "Example: 2026-S1" : "Contoh: 2026-S1"} className="mt-1 min-h-11 w-full rounded-control border border-border-strong bg-surface px-3 py-2" />
          {state.fieldErrors?.period && <p className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-danger"><Icon name="warning" className="mt-0.5 size-4" /><Msg text={state.fieldErrors.period} /></p>}
        </div>
      </div>
      <fieldset>
        <legend className="text-sm font-semibold"><T id="Tautkan laporan publik (opsional)" en="Link public reports (optional)" /></legend>
        {institutionId && availableReports.length ? (
          <ul className="mt-2 space-y-2">
            {availableReports.map((report) => (
              <li key={report.id}>
                <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-control border border-border p-3 text-sm hover:bg-surface-muted has-checked:border-brand-ink has-checked:bg-brand-soft">
                  <input type="checkbox" name="reportIds" value={report.id} className="mt-0.5 size-5 shrink-0 accent-brand-ink" />
                  <span><span className="font-semibold">{report.title}</span><br /><span className="text-text-muted"><LocalizedText text={report.zone} /> · <LocalizedText text={report.location} /> · {report.confirmations} <T id="konfirmasi" en="confirmations" /></span></span>
                </label>
              </li>
            ))}
          </ul>
        ) : <p className="mt-2 rounded-control border border-dashed border-border-strong bg-surface-muted px-3 py-2.5 text-sm text-text-muted">{institutionId ? <T id="Tidak ada laporan terbuka untuk gedung ini." en="No open reports for this building." /> : <T id="Pilih gedung untuk melihat laporan yang dapat ditautkan." en="Choose a building to see reports that can be linked." />}</p>}
      </fieldset>
      {state.error && <p role="alert" className="flex items-start gap-2 rounded-control border border-status-gagal-border bg-status-gagal-bg px-3 py-2.5 text-sm font-semibold text-status-gagal"><Icon name="warning" className="mt-0.5 size-4" /><Msg text={state.error} /></p>}
      <div className="border-t border-border pt-4">
        <button type="submit" disabled={pending} className="inline-flex min-h-11 items-center rounded-control bg-brand px-4 text-sm font-semibold text-on-brand hover:bg-brand-hover px-5 disabled:opacity-60">
          {pending ? <T id="Membuat draft..." en="Creating draft..." /> : <T id="Mulai Audit · Simpan Draft" en="Start Audit · Save Draft" />}
        </button>
      </div>
    </form>
  );
}
