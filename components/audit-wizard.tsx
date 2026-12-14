"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { saveAudit, type AuditActionState } from "@/app/actions/audits";
import { EvidenceImage } from "@/components/evidence-image";
import { complianceFor, totalScore, zoneScore, type ResponseValue, type ScoredItem } from "@/lib/scoring";
import { RESPONSE_LABEL, RESPONSE_LABEL_EN } from "@/lib/labels";
import { ComplianceBadge, ReportStatusBadge } from "@/components/compliance";
import { Icon } from "@/components/icons";
import { LocalizedText, Msg, T, useUiPreferences } from "@/components/ui-preferences";
import { ZONE_STAGES } from "@/lib/labels";
import { localizeCampusText } from "@/lib/localization";

type Indicator = {
  id: number;
  name: string;
  description: string | null;
  zoneId: number;
  zoneName: string;
  itemWeight: number;
  status: ResponseValue | "";
  note: string;
  photo: string | null;
};
type Zone = { id: number; name: string; description: string | null; weight: number; stage: number; indicators: Indicator[] };
type LinkedReport = { id: number; title: string; zone: string; location: string; status: string; confirmations: number; selected: boolean };

const initialState: AuditActionState = {};
function scoreLabel(value: number | null) {
  return value === null ? "–" : `${value.toFixed(1)} / 100`;
}

export function AuditWizard({
  auditId,
  institutionId,
  institutionName,
  area,
  period,
  publishedScore,
  recommendation,
  zones,
  linkedReports,
  published,
}: {
  auditId: number;
  institutionId: number;
  institutionName: string;
  area: string;
  period: string;
  publishedScore: number;
  recommendation: string;
  zones: Zone[];
  linkedReports: LinkedReport[];
  published: boolean;
}) {
  const [stage, setStage] = useState(1);
  const { language } = useUiPreferences();
  const [state, action, pending] = useActionState(saveAudit, initialState);
  const [statuses, setStatuses] = useState<Record<number, ResponseValue | "">>(() => Object.fromEntries(zones.flatMap((zone) => zone.indicators.map((item) => [item.id, item.status]))));
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) formRef.current?.querySelectorAll<HTMLInputElement>('input[type="file"]').forEach((input) => { input.value = ""; });
  }, [state]);

  const allIndicators = useMemo(() => zones.flatMap((zone) => zone.indicators), [zones]);
  const scoreItems: ScoredItem[] = allIndicators.flatMap((indicator) => {
    const status = statuses[indicator.id];
    return status ? [{ zoneId: indicator.zoneId, bobot: indicator.itemWeight, status }] : [];
  });
  const score = scoreItems.some((item) => item.status !== "na") ? totalScore(scoreItems, zones.map((zone) => ({ zoneId: zone.id, bobot: zone.weight }))) : null;
  const status = score === null ? null : complianceFor(score);

  if (published) {
    return (
      <section className="mt-5 rounded-panel border border-border border-l-8 border-l-status-memenuhi-border bg-surface p-card shadow-card sm:p-6">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-status-memenuhi"><Icon name="checkCircle" /><T id="Audit Terbit" en="Audit Published" /></p>
        <h1 className="mt-1 text-2xl font-extrabold">{institutionName}</h1>
        <p className="mt-1 text-text-muted"><LocalizedText text={area} /> · {period}</p>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <p className="text-5xl font-extrabold">{publishedScore.toFixed(2)}<span className="text-lg font-semibold text-text-muted">/100</span></p>
          <p className="flex items-center gap-2 text-sm font-semibold"><span><T id="Status:" en="Status:" /></span><ComplianceBadge status={complianceFor(publishedScore)} /></p>
        </div>
        <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
          <Link href={`/dashboard/auditor/audits/${auditId}/export/csv`} className="inline-flex min-h-11 items-center rounded-control border border-border-strong px-4 text-sm font-semibold hover:bg-surface-muted"><T id="Unduh CSV" en="Download CSV" /></Link>
          <Link href={`/dashboard/auditor/audits/${auditId}/print`} className="inline-flex min-h-11 items-center rounded-control bg-brand px-4 text-sm font-semibold text-on-brand hover:bg-brand-hover"><T id="Buka Laporan PDF / Cetak" en="Open PDF / Print Report" /></Link>
        </div>
      </section>
    );
  }

  return (
    <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <form ref={formRef} action={action} className="min-w-0 space-y-5">
        <input type="hidden" name="auditId" value={auditId} />
        <nav aria-label={language === "en" ? "Audit steps" : "Tahapan audit"} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[["Setup Audit", "Audit Setup"], ["Akses Masuk", "Entrance Access"], ["Sirkulasi & Sanitasi", "Circulation & Sanitation"], ["Informasi & Evakuasi", "Information & Evacuation"]].map(([label, english], index) => (
            <button key={label} type="button" onClick={() => setStage(index + 1)} aria-current={stage === index + 1 ? "step" : undefined} className={`flex min-h-11 items-center gap-2.5 rounded-control border px-3 py-2 text-left text-xs sm:text-sm ${stage === index + 1 ? "border-brand-ink border-b-4 bg-brand-soft font-bold text-text" : "border-border bg-surface font-semibold text-text-muted hover:bg-surface-muted"}`}>
              <span aria-hidden="true" className={`grid size-7 shrink-0 place-items-center rounded-pill border text-xs font-bold ${stage === index + 1 ? "border-brand-ink bg-brand text-on-brand" : "border-border-strong"}`}>{index + 1}</span>
              <span><span className="sr-only"><T id={`Tahap ${index + 1}: `} en={`Step ${index + 1}: `} /></span><T id={label} en={english} /></span>
            </button>
          ))}
        </nav>

        <section hidden={stage !== 1} aria-labelledby="stage-1-title" className="rounded-card border border-border bg-surface p-card shadow-card sm:p-6">
          <h2 id="stage-1-title" className="text-xl font-bold"><T id="Tahap 1 · Setup Audit" en="Step 1 · Audit Setup" /></h2>
          <p className="mt-2 font-semibold">{institutionName}</p>
          <input type="hidden" name="institutionId" value={institutionId} />
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="audit-area" className="block text-sm font-semibold"><T id="Cakupan area/gedung" en="Area/building scope" /></label>
              <input id="audit-area" name="area" required minLength={3} maxLength={150} defaultValue={area} className="mt-1 min-h-11 w-full rounded-control border border-border-strong bg-surface px-3 py-2" />
            </div>
            <div>
              <label htmlFor="audit-period" className="block text-sm font-semibold"><T id="Periode audit" en="Audit period" /></label>
              <input id="audit-period" name="period" required maxLength={50} defaultValue={period} className="mt-1 min-h-11 w-full rounded-control border border-border-strong bg-surface px-3 py-2" />
            </div>
          </div>
          <fieldset className="mt-5">
            <legend className="text-sm font-semibold"><T id="Laporan publik yang ditautkan" en="Linked public reports" /></legend>
            {linkedReports.length ? (
              <ul className="mt-2 space-y-2">
                {linkedReports.map((report) => (
                  <li key={report.id}>
                    <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-control border border-border p-3 text-sm hover:bg-surface-muted has-checked:border-brand-ink has-checked:bg-brand-soft">
                      <input type="checkbox" name="reportIds" value={report.id} defaultChecked={report.selected} className="mt-0.5 size-5 shrink-0 accent-brand-ink" />
                      <span className="min-w-0 flex-1"><span className="flex flex-wrap items-start justify-between gap-2"><span className="font-semibold">{report.title}</span><ReportStatusBadge status={report.status} /></span><span className="mt-1 block text-text-muted"><LocalizedText text={report.zone} /> · <LocalizedText text={report.location} /> · {report.confirmations} <T id="konfirmasi" en="confirmations" /></span></span>
                    </label>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-2 text-sm text-text-muted"><T id="Tidak ada laporan terbuka untuk gedung ini." en="No open reports for this building." /></p>}
          </fieldset>
        </section>

        {ZONE_STAGES.map((step) => (
          <section key={step} hidden={stage !== step} aria-labelledby={`stage-${step}-title`} className="space-y-4">
            <div className="rounded-card border border-border bg-surface p-card shadow-card sm:p-6">
              <h2 id={`stage-${step}-title`} className="text-xl font-bold">
                {step === 2 ? <T id="Tahap 2 · Zona Eksterior & Akses Masuk" en="Step 2 · Exterior & Entrance Access" /> : step === 3 ? <T id="Tahap 3 · Sirkulasi Internal & Fasilitas Utama" en="Step 3 · Internal Circulation & Key Facilities" /> : <T id="Tahap 4 · Informasi, Evakuasi & Bukti" en="Step 4 · Information, Evacuation & Evidence" />}
              </h2>
              <p className="mt-1 text-sm text-text-muted"><T id="Pilih status untuk setiap indikator. Pilihan Tidak berlaku tidak masuk ke perhitungan skor." en="Choose a status for each indicator. Not applicable responses are excluded from scoring." /></p>
            </div>
            {zones.filter((zone) => zone.stage === step).map((zone) => (
              <fieldset key={zone.id} className="rounded-card border border-border bg-surface p-card shadow-card sm:p-6">
                <legend className="px-1 text-lg font-bold"><LocalizedText text={zone.name} /> <span className="text-sm font-normal text-text-muted">(<T id="bobot" en="weight" /> {zone.weight}%)</span></legend>
                {zone.description && <p className="mb-4 text-sm text-text-muted"><LocalizedText text={zone.description} /></p>}
                <ul className="space-y-5">
                  {zone.indicators.map((indicator) => (
                    <li key={indicator.id} className="border-t border-border pt-4 first:border-0 first:pt-0">
                      <h3 className="font-semibold"><LocalizedText text={indicator.name} /> <span className="text-xs font-normal text-text-muted">· <T id="bobot" en="weight" /> {indicator.itemWeight}%</span></h3>
                      {indicator.description && <p className="mt-1 text-sm text-text-muted"><LocalizedText text={indicator.description} /></p>}
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <div>
                          <label htmlFor={`response-${indicator.id}`} className="block text-sm font-semibold"><T id="Status penilaian" en="Assessment status" /></label>
                          <select id={`response-${indicator.id}`} name={`response_${indicator.id}`} value={statuses[indicator.id] ?? ""} onChange={(event) => setStatuses((current) => ({ ...current, [indicator.id]: event.target.value as ResponseValue | "" }))} className="mt-1 min-h-11 w-full rounded-control border border-border-strong bg-surface px-3 py-2 text-sm">
                            <option value=""><T id="Pilih status" en="Choose a status" /></option>
                            {(["memenuhi", "sebagian", "tidak_memenuhi", "na"] as ResponseValue[]).map((value) => <option key={value} value={value}><T id={`${RESPONSE_LABEL[value]}${value === "memenuhi" ? " (100)" : value === "sebagian" ? " (50)" : value === "tidak_memenuhi" ? " (0)" : " (dikecualikan)"}`} en={`${RESPONSE_LABEL_EN[value]}${value === "memenuhi" ? " (100)" : value === "sebagian" ? " (50)" : value === "tidak_memenuhi" ? " (0)" : " (excluded)"}`} /></option>)}
                          </select>
                        </div>
                        <div>
                          <label htmlFor={`note-${indicator.id}`} className="block text-sm font-semibold"><T id="Catatan temuan" en="Finding notes" /></label>
                          <textarea id={`note-${indicator.id}`} name={`note_${indicator.id}`} defaultValue={indicator.note} maxLength={2500} rows={2} className="mt-1 min-h-11 w-full rounded-control border border-border-strong bg-surface px-3 py-2 text-sm" />
                        </div>
                      </div>
                      <div className="mt-3">
                        <label htmlFor={`photo-${indicator.id}`} className="block text-sm font-semibold"><T id="Foto bukti (opsional, JPG/PNG/WebP maks. 5 MB)" en="Evidence photo (optional, JPG/PNG/WebP max. 5 MB)" /></label>
                        <input id={`photo-${indicator.id}`} name={`photo_${indicator.id}`} type="file" accept="image/jpeg,image/png,image/webp" className="mt-1 block w-full text-sm text-text-muted file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-control file:border file:border-border-strong file:bg-surface-muted file:px-4 file:text-sm file:font-semibold file:text-text hover:file:bg-brand-soft" />
                        {indicator.photo && <EvidenceImage src={indicator.photo} alt={{ id: `Foto bukti ${indicator.name}`, en: `Evidence photo ${localizeCampusText(indicator.name, "en")}` }} width={320} height={200} className="mt-2 max-h-40 w-auto rounded-control border border-border object-contain" />}
                      </div>
                    </li>
                  ))}
                </ul>
              </fieldset>
            ))}
            {step === 4 && (
              <div className="rounded-card border border-border bg-surface p-card shadow-card sm:p-6">
                <label htmlFor="audit-recommendation" className="block text-sm font-semibold"><T id="Rekomendasi perbaikan" en="Improvement recommendations" /></label>
                <textarea id="audit-recommendation" name="recommendation" defaultValue={recommendation} maxLength={5000} rows={5} className="mt-1 min-h-11 w-full rounded-control border border-border-strong bg-surface px-3 py-2 text-sm" />
              </div>
            )}
          </section>
        ))}

        {state.error && <p role="alert" className="flex items-start gap-2 rounded-control border border-status-gagal-border bg-status-gagal-bg px-3 py-2.5 text-sm font-semibold text-status-gagal"><Icon name="warning" className="mt-0.5 size-4" /><Msg text={state.error} /></p>}
        {state.success && <p role="status" className="flex items-start gap-2 rounded-control border border-status-memenuhi-border bg-status-memenuhi-bg px-3 py-2.5 text-sm font-semibold text-status-memenuhi"><Icon name="checkCircle" className="mt-0.5 size-4" /><Msg text={state.success} /></p>}
        {state.fieldErrors && Object.entries(state.fieldErrors).map(([key, message]) => <p key={key} role="alert" className="flex items-start gap-1.5 text-sm font-medium text-danger"><Icon name="warning" className="mt-0.5 size-4" /><Msg text={message} /></p>)}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface p-4 shadow-card">
          <div className="flex gap-2">
            <button type="button" disabled={stage === 1} onClick={() => setStage((current) => Math.max(1, current - 1))} className="inline-flex min-h-11 items-center rounded-control border border-border-strong px-4 text-sm font-semibold hover:bg-surface-muted disabled:opacity-50"><T id="Sebelumnya" en="Previous" /></button>
            <button type="button" disabled={stage === 4} onClick={() => setStage((current) => Math.min(4, current + 1))} className="inline-flex min-h-11 items-center rounded-control border border-brand-ink px-4 text-sm font-semibold text-brand-ink hover:bg-brand-soft disabled:opacity-50"><T id="Tahap Berikutnya" en="Next Step" /></button>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="submit" name="intent" value="draft" disabled={pending} className="inline-flex min-h-11 items-center rounded-control border border-border-strong px-4 text-sm font-semibold hover:bg-surface-muted disabled:opacity-60">{pending ? <T id="Menyimpan..." en="Saving..." /> : <T id="Simpan Draft" en="Save Draft" />}</button>
            {stage === 4 && <button type="submit" name="intent" value="publish" disabled={pending} className="inline-flex min-h-11 items-center gap-1.5 rounded-control bg-status-memenuhi-solid px-4 text-sm font-semibold text-on-brand hover:bg-status-memenuhi disabled:opacity-60"><Icon name="checkCircle" /><T id="Publikasikan Audit" en="Publish Audit" /></button>}
          </div>
        </div>
      </form>

      <aside aria-label={language === "en" ? "Provisional score summary" : "Ringkasan skor sementara"} className="h-fit rounded-card border border-border border-t-4 border-t-brand-ink bg-surface p-card shadow-card lg:sticky lg:top-4">
        <h2 className="text-lg font-bold"><T id="Skor Real-Time" en="Live Scores" /></h2>
        <p className="mt-3 text-sm text-text-muted"><T id="Skor total sementara" en="Projected total score" /></p>
        <p className="text-3xl font-extrabold">{score === null ? "–" : score.toFixed(2)}<span className="text-sm font-semibold text-text-muted">/100</span></p>
        <p className="mt-2 flex flex-wrap items-center gap-2 text-sm font-semibold"><span><T id="Status:" en="Status:" /></span>{status ? <ComplianceBadge status={status} /> : <span className="inline-flex items-center gap-1 rounded-pill border border-status-belum-border bg-status-belum-bg px-2.5 py-1 text-xs font-bold text-status-belum"><Icon name="schedule" /><T id="Belum dinilai" en="Not assessed" /></span>}</p>
        <ul className="mt-5 space-y-3">
          {zones.map((zone) => {
            const entries: ScoredItem[] = zone.indicators.flatMap((indicator) => {
              const current = statuses[indicator.id];
              return current ? [{ zoneId: zone.id, bobot: indicator.itemWeight, status: current }] : [];
            });
            return <li key={zone.id} className="border-t border-border pt-2 first:border-0 first:pt-0"><div className="flex justify-between gap-2 text-sm"><span><LocalizedText text={zone.name} /></span><strong>{scoreLabel(zoneScore(entries))}</strong></div></li>;
          })}
        </ul>
        <p className="mt-4 text-xs text-text-muted">{scoreItems.filter((item) => item.status !== "na").length} <T id="indikator dinilai · N/A tidak dihitung." en="indicators assessed · N/A excluded." /></p>
      </aside>
    </div>
  );
}
