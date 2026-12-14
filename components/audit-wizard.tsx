"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { saveAudit, type AuditActionState } from "@/app/actions/audits";
import { EvidenceImage } from "@/components/evidence-image";
import { ExportLinks } from "@/components/export-links";
import { complianceFor, totalScore, zoneScore, type ResponseValue, type ScoredItem } from "@/lib/scoring";
import { RESPONSE_CLASS, RESPONSE_LABEL, RESPONSE_LABEL_EN, ZONE_STAGES } from "@/lib/labels";
import { RESPONSE_ICON, ScoreBar, StatusBadge } from "@/components/compliance";
import { Icon } from "@/components/icons";
import { LocalizedText, Msg, T, useUiPreferences } from "@/components/ui-preferences";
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
const RESPONSE_VALUES: ResponseValue[] = ["memenuhi", "sebagian", "tidak_memenuhi", "na"];
const RESPONSE_HINT: Record<ResponseValue, { id: string; en: string }> = {
  memenuhi: { id: "Nilai 100", en: "Score 100" },
  sebagian: { id: "Nilai 50", en: "Score 50" },
  tidak_memenuhi: { id: "Nilai 0", en: "Score 0" },
  na: { id: "Tidak dihitung", en: "Excluded" },
};
const STEPS = [
  { id: "Setup Audit", en: "Audit Setup" },
  { id: "Akses Masuk", en: "Entrance Access" },
  { id: "Sirkulasi & Sanitasi", en: "Circulation & Sanitation" },
  { id: "Informasi & Evakuasi", en: "Information & Evacuation" },
];

const fieldClass = "mt-1.5 min-h-11 w-full rounded-control border border-outline bg-surface px-3 py-2 text-base";
const labelClass = "block text-base font-semibold";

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
  const stageChanged = useRef(false);

  useEffect(() => {
    if (state.success) formRef.current?.querySelectorAll<HTMLInputElement>('input[type="file"]').forEach((input) => { input.value = ""; });
  }, [state]);

  // Setelah pindah tahap, pindahkan fokus ke judul tahap agar pengguna keyboard/pembaca layar tidak tersesat.
  useEffect(() => {
    if (!stageChanged.current) return;
    document.querySelector('[aria-current="step"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
    document.getElementById(`stage-${stage}-title`)?.focus();
  }, [stage]);

  function goTo(next: number) {
    stageChanged.current = true;
    setStage(Math.min(4, Math.max(1, next)));
  }

  const allIndicators = useMemo(() => zones.flatMap((zone) => zone.indicators), [zones]);
  const scoreItems: ScoredItem[] = allIndicators.flatMap((indicator) => {
    const status = statuses[indicator.id];
    return status ? [{ zoneId: indicator.zoneId, bobot: indicator.itemWeight, status }] : [];
  });
  // Skor live memakai rumus yang sama dengan publikasi di server (lib/scoring.ts).
  const score = scoreItems.some((item) => item.status !== "na") ? totalScore(scoreItems, zones.map((zone) => ({ zoneId: zone.id, bobot: zone.weight }))) : null;
  const answered = scoreItems.length;
  const photos = allIndicators.filter((indicator) => indicator.photo).length;

  if (published) {
    return (
      <section aria-labelledby="audit-terbit" className="mt-5 overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <div className="flex flex-wrap items-center gap-3 border-b-4 border-accent bg-brand-strong px-card py-4 text-on-brand sm:px-6">
          <span className="rounded-control bg-accent-fill px-3 py-1 font-display text-2xl font-extrabold text-on-accent">{institutionName}</span>
          <h1 id="audit-terbit" className="text-xl font-bold"><T id="Audit Terbit" en="Audit Published" /></h1>
        </div>
        <div className="p-card sm:p-6">
          <p className="text-base text-text-muted"><LocalizedText text={area} /> · <span className="tabular-nums">{period}</span></p>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <p className="text-5xl font-extrabold tabular-nums">{publishedScore.toFixed(2)}<span className="text-base font-semibold text-text-muted">/100</span></p>
            <StatusBadge kind="gedung" status={complianceFor(publishedScore)} />
          </div>
          <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
            <ExportLinks auditId={auditId} />
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="mt-5">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-card border border-border bg-surface p-card shadow-card">
        <span className="rounded-control bg-brand-strong px-3 py-1.5 font-display text-2xl font-extrabold tracking-wide text-on-brand">{institutionName}</span>
        <div className="order-last w-full min-w-0 sm:order-none sm:w-auto sm:flex-1">
          <h1 className="text-xl leading-snug font-bold sm:text-2xl"><T id="Audit Aksesibilitas" en="Accessibility Audit" /> {institutionName}</h1>
          <p className="text-base text-text-muted">
            Draft #{auditId} · <LocalizedText text={area} /> · <span className="tabular-nums">{period}</span> · <span className="tabular-nums">{zones.length}</span> <T id="zona" en="zones" /> · <span className="tabular-nums">{allIndicators.length}</span> <T id="indikator" en="indicators" />
          </p>
        </div>
        <StatusBadge kind="audit" status="draft" />
      </header>

      <div className="mt-5 grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)_18rem] lg:items-start">
        {/* Stepper: bar horizontal di HP, kolom kiri di desktop. */}
        <nav aria-label={language === "en" ? "Audit steps" : "Tahapan audit"} className="-mx-4 overflow-x-auto px-4 pb-1 lg:mx-0 lg:overflow-visible lg:px-0 lg:pb-0">
          <ol className="flex gap-2 lg:flex-col">
            {STEPS.map((step, index) => {
              const number = index + 1;
              const current = stage === number;
              const stageIndicators = zones.filter((zone) => zone.stage === number).flatMap((zone) => zone.indicators);
              const done = stageIndicators.filter((indicator) => statuses[indicator.id]).length;
              return (
                <li key={step.id} className="shrink-0 lg:shrink">
                  <button
                    type="button"
                    onClick={() => goTo(number)}
                    aria-current={current ? "step" : undefined}
                    className={`flex min-h-11 w-48 items-start gap-3 rounded-control border px-3 py-2.5 text-left text-base lg:w-full ${current ? "border-2 border-brand-ink bg-brand-soft font-bold text-text" : "border-outline bg-surface font-semibold text-text hover:bg-surface-muted"}`}
                  >
                    <span aria-hidden="true" className={`grid size-8 shrink-0 place-items-center rounded-pill border-2 font-bold tabular-nums ${current ? "border-brand-ink bg-brand text-on-brand" : "border-outline"}`}>{number}</span>
                    <span className="min-w-0">
                      <span className="block text-base font-normal text-text-muted"><T id={`Tahap ${number} dari 4`} en={`Step ${number} of 4`} /></span>
                      <span className="block leading-snug"><T id={step.id} en={step.en} /></span>
                      {stageIndicators.length > 0 && (
                        <span className="mt-0.5 block text-base font-normal text-text-muted tabular-nums">
                          {done}/{stageIndicators.length} <span className="sr-only"><T id="indikator terisi" en="indicators answered" /></span>
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <form ref={formRef} action={action} className="min-w-0 space-y-5">
          <input type="hidden" name="auditId" value={auditId} />

          <section hidden={stage !== 1} aria-labelledby="stage-1-title" className="rounded-card border border-border bg-surface p-card shadow-card sm:p-6">
            <h2 id="stage-1-title" tabIndex={-1} className="text-2xl font-bold"><T id="Tahap 1 · Setup Audit" en="Step 1 · Audit Setup" /></h2>
            <input type="hidden" name="institutionId" value={institutionId} />
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="audit-area" className={labelClass}><T id="Cakupan area/gedung" en="Area/building scope" /></label>
                <input id="audit-area" name="area" required minLength={3} maxLength={150} defaultValue={area} className={fieldClass} />
              </div>
              <div>
                <label htmlFor="audit-period" className={labelClass}><T id="Periode audit" en="Audit period" /></label>
                <input id="audit-period" name="period" required maxLength={50} defaultValue={period} className={fieldClass} />
              </div>
            </div>
            <fieldset className="mt-5">
              <legend className={labelClass}><T id="Laporan publik yang ditautkan" en="Linked public reports" /></legend>
              {linkedReports.length ? (
                <ul className="mt-2 space-y-2">
                  {linkedReports.map((report) => (
                    <li key={report.id}>
                      <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-control border border-outline p-3 text-base hover:bg-surface-muted has-checked:border-2 has-checked:border-brand-ink has-checked:bg-brand-soft">
                        <input type="checkbox" name="reportIds" value={report.id} defaultChecked={report.selected} className="mt-0.5 size-5 shrink-0 accent-brand-ink" />
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-start justify-between gap-2"><span className="font-semibold">{report.title}</span><StatusBadge kind="laporan" status={report.status} /></span>
                          <span className="mt-1 block text-text-muted"><LocalizedText text={report.zone} /> · <LocalizedText text={report.location} /> · <span className="tabular-nums">{report.confirmations}</span> <T id="konfirmasi" en="confirmations" /></span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-2 text-base text-text-muted"><T id="Tidak ada laporan terbuka untuk gedung ini." en="No open reports for this building." /></p>}
            </fieldset>
          </section>

          {ZONE_STAGES.map((step) => (
            <section key={step} hidden={stage !== step} aria-labelledby={`stage-${step}-title`} className="space-y-5">
              <div className="rounded-card border border-border bg-surface p-card shadow-card sm:p-6">
                <h2 id={`stage-${step}-title`} tabIndex={-1} className="text-2xl font-bold">
                  {step === 2 ? <T id="Tahap 2 · Zona Eksterior & Akses Masuk" en="Step 2 · Exterior & Entrance Access" /> : step === 3 ? <T id="Tahap 3 · Sirkulasi Internal & Fasilitas Utama" en="Step 3 · Internal Circulation & Key Facilities" /> : <T id="Tahap 4 · Informasi, Evakuasi & Bukti" en="Step 4 · Information, Evacuation & Evidence" />}
                </h2>
                <p className="mt-1 text-base text-text-muted"><T id="Pilih status untuk setiap indikator. Pilihan Tidak berlaku tidak masuk ke perhitungan skor." en="Choose a status for each indicator. Not applicable responses are excluded from scoring." /></p>
              </div>
              {zones.filter((zone) => zone.stage === step).map((zone) => (
                <section key={zone.id} aria-labelledby={`zone-${zone.id}-title`} className="space-y-4">
                  <div className="border-l-4 border-brand-ink pl-3">
                    <h3 id={`zone-${zone.id}-title`} className="text-xl font-bold"><LocalizedText text={zone.name} /> <span className="text-base font-normal text-text-muted">· <T id="bobot zona" en="zone weight" /> <span className="tabular-nums">{zone.weight}%</span></span></h3>
                    {zone.description && <p className="mt-1 text-base text-text-muted"><LocalizedText text={zone.description} /></p>}
                  </div>
                  {zone.indicators.map((indicator) => (
                    <div key={indicator.id} className="rounded-card border border-border bg-surface p-card shadow-card sm:p-6">
                      <fieldset>
                        <legend className="float-left w-full text-lg leading-snug font-bold">
                          <LocalizedText text={indicator.name} />
                          <span className="block text-base font-normal text-text-muted"><T id="Bobot indikator" en="Indicator weight" /> <span className="tabular-nums">{indicator.itemWeight}%</span></span>
                        </legend>
                        {indicator.description && <p className="clear-left pt-1 text-base text-text-muted"><LocalizedText text={indicator.description} /></p>}
                        <div className="clear-left grid grid-cols-2 gap-2 pt-3 sm:grid-cols-4">
                          {RESPONSE_VALUES.map((value) => {
                            const checked = statuses[indicator.id] === value;
                            return (
                              <label
                                key={value}
                                className={`relative flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-card border px-2 py-3 text-center text-base ${checked ? `${RESPONSE_CLASS[value]} border-2 font-bold` : "border-outline bg-surface font-semibold text-text hover:bg-surface-muted"}`}
                              >
                                <input
                                  type="radio"
                                  name={`response_${indicator.id}`}
                                  value={value}
                                  checked={checked}
                                  onChange={() => setStatuses((current) => ({ ...current, [indicator.id]: value }))}
                                  className="absolute top-2 left-2 size-5 accent-brand-ink"
                                />
                                <Icon name={RESPONSE_ICON[value]} className="size-7" />
                                <span className="leading-tight"><T id={RESPONSE_LABEL[value]} en={RESPONSE_LABEL_EN[value]} /></span>
                                <span className="text-base font-normal"><T id={RESPONSE_HINT[value].id} en={RESPONSE_HINT[value].en} /></span>
                              </label>
                            );
                          })}
                        </div>
                      </fieldset>
                      <div className="mt-4 grid gap-4 md:grid-cols-2">
                        <div>
                          <label htmlFor={`note-${indicator.id}`} className={labelClass}><T id="Catatan temuan" en="Finding notes" /></label>
                          <textarea id={`note-${indicator.id}`} name={`note_${indicator.id}`} defaultValue={indicator.note} maxLength={2500} rows={3} className={fieldClass} />
                        </div>
                        <div>
                          <label htmlFor={`photo-${indicator.id}`} className="flex items-center gap-2 text-base font-semibold"><Icon name="addPhoto" className="size-5 text-brand-ink" /><T id="Foto bukti (opsional, JPG/PNG/WebP maks. 5 MB)" en="Evidence photo (optional, JPG/PNG/WebP max. 5 MB)" /></label>
                          <input id={`photo-${indicator.id}`} name={`photo_${indicator.id}`} type="file" accept="image/jpeg,image/png,image/webp" className="mt-1.5 block w-full rounded-control border border-dashed border-outline bg-surface-muted p-2 text-base text-text-muted file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-control file:border file:border-outline file:bg-surface file:px-4 file:text-base file:font-semibold file:text-text hover:file:bg-brand-soft" />
                          {indicator.photo && <EvidenceImage src={indicator.photo} alt={{ id: `Foto bukti ${indicator.name}`, en: `Evidence photo ${localizeCampusText(indicator.name, "en")}` }} width={320} height={200} className="mt-2 max-h-40 w-auto rounded-control border border-border object-contain" />}
                        </div>
                      </div>
                    </div>
                  ))}
                </section>
              ))}
              {step === 4 && (
                <div className="rounded-card border border-border bg-surface p-card shadow-card sm:p-6">
                  <label htmlFor="audit-recommendation" className={labelClass}><T id="Rekomendasi perbaikan" en="Improvement recommendations" /></label>
                  <textarea id="audit-recommendation" name="recommendation" defaultValue={recommendation} maxLength={5000} rows={5} className={fieldClass} />
                </div>
              )}
            </section>
          ))}

          {state.error && <p role="alert" className="flex items-start gap-2 rounded-control border border-status-gagal-border bg-status-gagal-bg px-3 py-2.5 text-base font-semibold text-status-gagal"><Icon name="warning" className="mt-0.5 size-5" /><Msg text={state.error} /></p>}
          {state.success && <p role="status" className="flex items-start gap-2 rounded-control border border-status-memenuhi-border bg-status-memenuhi-bg px-3 py-2.5 text-base font-semibold text-status-memenuhi"><Icon name="checkCircle" className="mt-0.5 size-5" /><Msg text={state.success} /></p>}
          {state.fieldErrors && Object.entries(state.fieldErrors).map(([key, message]) => <p key={key} role="alert" className="flex items-start gap-1.5 text-base font-medium text-danger"><Icon name="warning" className="mt-0.5 size-5" /><Msg text={message} /></p>)}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface p-4 shadow-card">
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={stage === 1} onClick={() => goTo(stage - 1)} className="inline-flex min-h-11 items-center gap-1.5 rounded-control border border-outline bg-surface px-4 text-base font-semibold hover:bg-surface-muted disabled:cursor-not-allowed disabled:border-dashed disabled:text-text-muted"><Icon name="arrowBack" className="size-5" /><T id="Sebelumnya" en="Previous" /></button>
              <button type="button" disabled={stage === 4} onClick={() => goTo(stage + 1)} className="inline-flex min-h-11 items-center gap-1.5 rounded-control border border-brand-ink bg-surface px-4 text-base font-semibold text-brand-ink hover:bg-brand-soft disabled:cursor-not-allowed disabled:border-dashed disabled:border-outline disabled:text-text-muted"><T id="Tahap Berikutnya" en="Next Step" /><Icon name="arrowForward" className="size-5" /></button>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="submit" name="intent" value="draft" disabled={pending} className="inline-flex min-h-11 items-center gap-1.5 rounded-control border border-outline bg-surface px-4 text-base font-semibold hover:bg-surface-muted disabled:opacity-60"><Icon name="edit" className="size-5" />{pending ? <T id="Menyimpan..." en="Saving..." /> : <T id="Simpan Draft" en="Save Draft" />}</button>
              {stage === 4 && <button type="submit" name="intent" value="publish" disabled={pending} className="inline-flex min-h-11 items-center gap-1.5 rounded-control bg-brand px-4 text-base font-semibold text-on-brand hover:bg-brand-hover disabled:opacity-60"><Icon name="publish" className="size-5" /><T id="Publikasikan Audit" en="Publish Audit" /></button>}
            </div>
          </div>
        </form>

        {/* Panel skor: kolom kanan sticky di desktop; di HP berada di bawah form dan tidak sticky. */}
        <aside aria-labelledby="skor-live" className="rounded-card border border-border border-t-4 border-t-brand-ink bg-surface p-card shadow-card lg:sticky lg:top-4">
          <h2 id="skor-live" className="text-lg font-bold"><T id="Skor Real-Time" en="Live Score" /></h2>
          <p className="mt-3 text-base text-text-muted"><T id="Skor total sementara" en="Projected total score" /></p>
          <p className="text-5xl font-extrabold tabular-nums">{score === null ? <><span aria-hidden="true">—</span><span className="sr-only"><T id="Belum ada skor" en="No score yet" /></span></> : score.toFixed(2)}<span className="text-base font-semibold text-text-muted">/100</span></p>
          <div className="mt-2">{score === null ? <StatusBadge kind="gedung" status="belum" /> : <StatusBadge kind="gedung" status={complianceFor(score)} />}</div>
          {score !== null && <div className="mt-3"><ScoreBar score={score} label={{ id: "Skor total sementara", en: "Projected total score" }} /></div>}
          <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4">
            <div><dt className="text-base text-text-muted"><T id="Indikator terisi" en="Indicators answered" /></dt><dd className="text-xl font-bold tabular-nums">{answered} / {allIndicators.length}</dd></div>
            <div><dt className="text-base text-text-muted"><T id="Foto tersimpan" en="Saved photos" /></dt><dd className="text-xl font-bold tabular-nums">{photos}</dd></div>
          </dl>
          <ul className="mt-4 space-y-3 border-t border-border pt-4">
            {zones.map((zone) => {
              const entries: ScoredItem[] = zone.indicators.flatMap((indicator) => {
                const current = statuses[indicator.id];
                return current ? [{ zoneId: zone.id, bobot: indicator.itemWeight, status: current }] : [];
              });
              const value = zoneScore(entries);
              return (
                <li key={zone.id} className="flex items-baseline justify-between gap-2 text-base">
                  <span><LocalizedText text={zone.name} /></span>
                  <strong className="shrink-0 tabular-nums">{value === null ? "—" : value.toFixed(1)}</strong>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-base text-text-muted"><T id="N/A tidak dihitung dalam skor." en="N/A is excluded from the score." /></p>
        </aside>
      </div>
    </div>
  );
}
