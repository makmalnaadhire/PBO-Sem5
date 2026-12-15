"use client";

import { useActionState, useMemo, useState } from "react";
import { createAuditDraft, type AuditActionState } from "@/app/actions/audits";
import { Icon } from "@/components/icons";
import { LocalizedText, Msg, T, useUiPreferences, TOption } from "@/components/ui-preferences";
import { localizeCampusText } from "@/lib/localization";

type ReportOption = { id: number; institutionId: number; title: string; institution: string; zone: string; location: string; confirmations: number };
const initialState: AuditActionState = {};
const STEPS = [
  { id: "Setup Audit", en: "Audit Setup" },
  { id: "Akses Masuk", en: "Entrance Access" },
  { id: "Sirkulasi & Sanitasi", en: "Circulation & Sanitation" },
  { id: "Informasi & Evakuasi", en: "Information & Evacuation" },
];
const fieldClass = "mt-1.5 min-h-11 w-full rounded-control border border-outline bg-surface px-3 py-2 text-base";
const labelClass = "block text-base font-semibold";
const errorClass = "mt-1.5 flex items-start gap-1.5 text-base font-medium text-danger";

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

  const selected = institutions.find((institution) => String(institution.id) === institutionId);

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)_18rem] lg:items-start">
      {/* Stepper yang sama dengan wizard; tahap 2–4 baru terbuka setelah draft dibuat. */}
      <nav aria-label={language === "en" ? "Audit steps" : "Tahapan audit"} className="-mx-4 overflow-x-auto px-4 pb-1 lg:mx-0 lg:overflow-visible lg:px-0 lg:pb-0">
        <ol className="flex gap-2 lg:flex-col">
          {STEPS.map((step, index) => {
            const current = index === 0;
            return (
              <li key={step.id} aria-current={current ? "step" : undefined} className={`flex min-h-11 w-48 shrink-0 items-start gap-3 rounded-control border px-3 py-2.5 text-base lg:w-full ${current ? "border-2 border-brand-ink bg-brand-soft font-bold" : "border-dashed border-outline bg-surface font-semibold"}`}>
                <span aria-hidden="true" className={`grid size-8 shrink-0 place-items-center rounded-pill border-2 font-bold tabular-nums ${current ? "border-brand-ink bg-brand text-on-brand" : "border-outline"}`}>{index + 1}</span>
                <span className="min-w-0">
                  <span className="block font-normal text-text-muted"><T id={`Tahap ${index + 1} dari 4`} en={`Step ${index + 1} of 4`} /></span>
                  <span className="block leading-snug"><T id={step.id} en={step.en} /></span>
                  {!current && <span className="block font-normal text-text-muted"><T id="Setelah draft dibuat" en="After the draft is created" /></span>}
                </span>
              </li>
            );
          })}
        </ol>
      </nav>

    <form action={action} className="min-w-0 space-y-5 rounded-card border border-border bg-surface p-card shadow-card sm:p-6">
      <h2 className="text-2xl font-bold"><T id="Tahap 1 · Setup Audit" en="Step 1 · Audit Setup" /></h2>
      <div>
        <label htmlFor="audit-institution" className={labelClass}><T id="Gedung kampus" en="Campus building" /></label>
        <select id="audit-institution" name="institutionId" value={institutionId} onChange={(event) => setInstitutionId(event.target.value)} required className={fieldClass}>
          <option value=""><TOption id="Pilih gedung kampus" en="Choose a campus building" /></option>
          {institutions.map((institution) => <option key={institution.id} value={institution.id}>{institution.name} · {localizeCampusText(institution.location, language)}</option>)}
        </select>
        {state.fieldErrors?.institutionId && <p className={errorClass}><Icon name="warning" className="mt-0.5 size-5" /><Msg text={state.fieldErrors.institutionId} /></p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="audit-area" className={labelClass}><T id="Cakupan area/gedung" en="Area/building scope" /></label>
          <input id="audit-area" name="area" required minLength={3} maxLength={150} placeholder={language === "en" ? "Example: Main building and parking area" : "Contoh: Gedung utama dan area parkir"} className={fieldClass} />
          {state.fieldErrors?.area && <p className={errorClass}><Icon name="warning" className="mt-0.5 size-5" /><Msg text={state.fieldErrors.area} /></p>}
        </div>
        <div>
          <label htmlFor="audit-period" className={labelClass}><T id="Periode audit" en="Audit period" /></label>
          <input id="audit-period" name="period" required maxLength={50} defaultValue={`${new Date().getFullYear()}-S1`} placeholder={language === "en" ? "Example: 2026-S1" : "Contoh: 2026-S1"} className={fieldClass} />
          {state.fieldErrors?.period && <p className={errorClass}><Icon name="warning" className="mt-0.5 size-5" /><Msg text={state.fieldErrors.period} /></p>}
        </div>
      </div>
      <fieldset>
        <legend className={labelClass}><T id="Tautkan laporan publik (opsional)" en="Link public reports (optional)" /></legend>
        {institutionId && availableReports.length ? (
          <ul className="mt-2 space-y-2">
            {availableReports.map((report) => (
              <li key={report.id}>
                <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-control border border-outline p-3 text-base hover:bg-surface-muted has-checked:border-2 has-checked:border-brand-ink has-checked:bg-brand-soft">
                  <input type="checkbox" name="reportIds" value={report.id} className="mt-0.5 size-5 shrink-0 accent-brand-ink" />
                  <span><span className="font-semibold">{report.title}</span><br /><span className="text-text-muted"><LocalizedText text={report.zone} /> · <LocalizedText text={report.location} /> · <span className="tabular-nums">{report.confirmations}</span> <T id="konfirmasi" en="confirmations" /></span></span>
                </label>
              </li>
            ))}
          </ul>
        ) : <p className="mt-2 rounded-control border border-dashed border-outline bg-surface-muted px-3 py-2.5 text-base text-text-muted">{institutionId ? <T id="Tidak ada laporan terbuka untuk gedung ini." en="No open reports for this building." /> : <T id="Pilih gedung untuk melihat laporan yang dapat ditautkan." en="Choose a building to see reports that can be linked." />}</p>}
      </fieldset>
      {state.error && <p role="alert" className="flex items-start gap-2 rounded-control border border-status-gagal-border bg-status-gagal-bg px-3 py-2.5 text-base font-semibold text-status-gagal"><Icon name="warning" className="mt-0.5 size-5" /><Msg text={state.error} /></p>}
      <div className="border-t border-border pt-4">
        <button type="submit" disabled={pending} className="inline-flex min-h-11 items-center gap-1.5 rounded-control bg-brand px-5 text-base font-semibold text-on-brand hover:bg-brand-hover disabled:opacity-60">
          <Icon name="edit" className="size-5" />
          {pending ? <T id="Membuat draft..." en="Creating draft..." /> : <T id="Mulai Audit · Simpan Draft" en="Start Audit · Save Draft" />}
        </button>
      </div>
    </form>

      <aside aria-labelledby="ringkasan-setup" className="rounded-card border border-border border-t-4 border-t-brand-ink bg-surface p-card shadow-card lg:sticky lg:top-4">
        <h2 id="ringkasan-setup" className="text-lg font-bold"><T id="Ringkasan Setup" en="Setup Summary" /></h2>
        {selected ? (
          <>
            <p className="mt-3 inline-flex rounded-control bg-brand-strong px-3 py-1 font-display text-2xl font-extrabold text-on-brand">{selected.name}</p>
            <p className="mt-2 text-base text-text-muted"><LocalizedText text={selected.location} /></p>
            <p className="mt-3 text-base"><span className="font-bold tabular-nums">{availableReports.length}</span> <T id="laporan terbuka dapat ditautkan" en="open reports can be linked" /></p>
          </>
        ) : (
          <p className="mt-3 text-base text-text-muted"><T id="Pilih gedung untuk melihat ringkasannya." en="Choose a building to see its summary." /></p>
        )}
        <p className="mt-4 border-t border-border pt-4 text-base text-text-muted"><T id="Skor real-time muncul di tahap 2–4 setelah draft dibuat." en="The live score appears in steps 2–4 once the draft is created." /></p>
      </aside>
    </div>
  );
}
