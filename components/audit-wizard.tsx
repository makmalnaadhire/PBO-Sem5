"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { saveAudit, type AuditActionState } from "@/app/actions/audits";
import { EvidenceImage } from "@/components/evidence-image";
import { complianceFor, totalScore, zoneScore, type ResponseValue, type ScoredItem } from "@/lib/scoring";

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
const STATUS_LABEL: Record<ResponseValue, string> = {
  memenuhi: "Memenuhi (100)",
  sebagian: "Sebagian (50)",
  tidak_memenuhi: "Tidak memenuhi (0)",
  na: "Tidak berlaku (dikecualikan)",
};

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
      <section className="mt-5 rounded-lg border border-green-800 bg-white p-5 shadow-sm">
        <p className="text-sm font-bold uppercase tracking-wide text-green-900">Audit Published</p>
        <h1 className="mt-1 text-2xl font-extrabold">{institutionName}</h1>
        <p className="mt-1 text-gray-700">{area} · {period}</p>
        <p className="mt-4 text-4xl font-extrabold">{publishedScore.toFixed(2)}<span className="text-lg">/100</span></p>
        <p className="mt-1 font-semibold">Status: {complianceFor(publishedScore).replaceAll("_", " ")}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href={`/dashboard/auditor/audits/${auditId}/export/csv`} className="rounded border border-gray-700 px-4 py-2 text-sm font-semibold hover:bg-gray-100">Unduh CSV</Link>
          <Link href={`/dashboard/auditor/audits/${auditId}/print`} className="rounded bg-blue-800 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900">Buka Laporan PDF / Cetak</Link>
        </div>
      </section>
    );
  }

  return (
    <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <form ref={formRef} action={action} className="min-w-0 space-y-5">
        <input type="hidden" name="auditId" value={auditId} />
        <nav aria-label="Tahapan audit" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {["Setup Audit", "Akses Masuk", "Sirkulasi & Sanitasi", "Informasi & Evakuasi"].map((label, index) => (
            <button key={label} type="button" onClick={() => setStage(index + 1)} aria-current={stage === index + 1 ? "step" : undefined} className={`rounded border px-3 py-2 text-left text-xs font-semibold sm:text-sm ${stage === index + 1 ? "border-blue-800 bg-blue-50 text-blue-950" : "border-gray-400 bg-white text-gray-700"}`}>
              <span className="block text-xs">Tahap {index + 1}</span>{label}
            </button>
          ))}
        </nav>

        <section hidden={stage !== 1} aria-labelledby="stage-1-title" className="rounded-lg border border-gray-300 bg-white p-5 shadow-sm">
          <h2 id="stage-1-title" className="text-xl font-bold">Tahap 1 · Setup Audit</h2>
          <p className="mt-2 font-semibold">{institutionName}</p>
          <input type="hidden" name="institutionId" value={institutionId} />
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="audit-area" className="block text-sm font-semibold">Cakupan area/gedung</label>
              <input id="audit-area" name="area" required minLength={3} maxLength={150} defaultValue={area} className="mt-1 w-full rounded border border-gray-500 bg-white px-3 py-2" />
            </div>
            <div>
              <label htmlFor="audit-period" className="block text-sm font-semibold">Periode audit</label>
              <input id="audit-period" name="period" required maxLength={50} defaultValue={period} className="mt-1 w-full rounded border border-gray-500 bg-white px-3 py-2" />
            </div>
          </div>
          <fieldset className="mt-5">
            <legend className="text-sm font-semibold">Laporan publik yang ditautkan</legend>
            {linkedReports.length ? (
              <ul className="mt-2 space-y-2">
                {linkedReports.map((report) => (
                  <li key={report.id}>
                    <label className="flex items-start gap-2 rounded border border-gray-300 p-3 text-sm">
                      <input type="checkbox" name="reportIds" value={report.id} defaultChecked={report.selected} className="mt-0.5 size-4" />
                      <span><span className="font-semibold">{report.title}</span><br /><span className="text-gray-700">{report.zone} · {report.location} · {report.confirmations} konfirmasi · {report.status}</span></span>
                    </label>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-2 text-sm text-gray-600">Tidak ada laporan terbuka untuk institusi ini.</p>}
          </fieldset>
        </section>

        {[2, 3, 4].map((step) => (
          <section key={step} hidden={stage !== step} aria-labelledby={`stage-${step}-title`} className="space-y-4">
            <div className="rounded-lg border border-gray-300 bg-white p-5 shadow-sm">
              <h2 id={`stage-${step}-title`} className="text-xl font-bold">
                {step === 2 ? "Tahap 2 · Zona Eksterior & Akses Masuk" : step === 3 ? "Tahap 3 · Sirkulasi Internal & Fasilitas Utama" : "Tahap 4 · Informasi, Evakuasi & Bukti"}
              </h2>
              <p className="mt-1 text-sm text-gray-700">Pilih status untuk setiap indikator. Pilihan Tidak berlaku tidak masuk ke perhitungan skor.</p>
            </div>
            {zones.filter((zone) => zone.stage === step).map((zone) => (
              <fieldset key={zone.id} className="rounded-lg border border-gray-300 bg-white p-5 shadow-sm">
                <legend className="px-1 text-lg font-bold">{zone.name} <span className="text-sm font-normal text-gray-600">(bobot {zone.weight}%)</span></legend>
                {zone.description && <p className="mb-4 text-sm text-gray-700">{zone.description}</p>}
                <ul className="space-y-5">
                  {zone.indicators.map((indicator) => (
                    <li key={indicator.id} className="border-t border-gray-200 pt-4 first:border-0 first:pt-0">
                      <h3 className="font-semibold">{indicator.name} <span className="text-xs font-normal text-gray-600">· bobot {indicator.itemWeight}%</span></h3>
                      {indicator.description && <p className="mt-1 text-sm text-gray-700">{indicator.description}</p>}
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <div>
                          <label htmlFor={`response-${indicator.id}`} className="block text-sm font-semibold">Status penilaian</label>
                          <select id={`response-${indicator.id}`} name={`response_${indicator.id}`} value={statuses[indicator.id] ?? ""} onChange={(event) => setStatuses((current) => ({ ...current, [indicator.id]: event.target.value as ResponseValue | "" }))} className="mt-1 w-full rounded border border-gray-500 bg-white px-3 py-2 text-sm">
                            <option value="">Pilih status</option>
                            {Object.entries(STATUS_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                          </select>
                        </div>
                        <div>
                          <label htmlFor={`note-${indicator.id}`} className="block text-sm font-semibold">Catatan temuan</label>
                          <textarea id={`note-${indicator.id}`} name={`note_${indicator.id}`} defaultValue={indicator.note} maxLength={2500} rows={2} className="mt-1 w-full rounded border border-gray-500 bg-white px-3 py-2 text-sm" />
                        </div>
                      </div>
                      <div className="mt-3">
                        <label htmlFor={`photo-${indicator.id}`} className="block text-sm font-semibold">Foto bukti (opsional, JPG/PNG/WebP maks. 5 MB)</label>
                        <input id={`photo-${indicator.id}`} name={`photo_${indicator.id}`} type="file" accept="image/jpeg,image/png,image/webp" className="mt-1 block w-full text-sm" />
                        {indicator.photo && <EvidenceImage src={indicator.photo} alt={`Foto bukti ${indicator.name}`} width={320} height={200} className="mt-2 max-h-40 w-auto rounded object-contain" />}
                      </div>
                    </li>
                  ))}
                </ul>
              </fieldset>
            ))}
            {step === 4 && (
              <div className="rounded-lg border border-gray-300 bg-white p-5 shadow-sm">
                <label htmlFor="audit-recommendation" className="block text-sm font-semibold">Rekomendasi perbaikan</label>
                <textarea id="audit-recommendation" name="recommendation" defaultValue={recommendation} maxLength={5000} rows={5} className="mt-1 w-full rounded border border-gray-500 bg-white px-3 py-2 text-sm" />
              </div>
            )}
          </section>
        ))}

        {state.error && <p role="alert" className="rounded bg-red-50 p-3 text-sm font-semibold text-red-900">{state.error}</p>}
        {state.success && <p role="status" className="rounded bg-green-50 p-3 text-sm font-semibold text-green-900">{state.success}</p>}
        {state.fieldErrors && Object.entries(state.fieldErrors).map(([key, message]) => <p key={key} role="alert" className="text-sm text-red-800">{message}</p>)}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-300 bg-white p-4">
          <div className="flex gap-2">
            <button type="button" disabled={stage === 1} onClick={() => setStage((current) => Math.max(1, current - 1))} className="rounded border border-gray-700 px-3 py-2 text-sm font-semibold disabled:opacity-50">Sebelumnya</button>
            <button type="button" disabled={stage === 4} onClick={() => setStage((current) => Math.min(4, current + 1))} className="rounded border border-blue-800 px-3 py-2 text-sm font-semibold text-blue-800 disabled:opacity-50">Tahap Berikutnya</button>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="submit" name="intent" value="draft" disabled={pending} className="rounded border border-gray-700 px-4 py-2 text-sm font-semibold hover:bg-gray-100 disabled:opacity-60">{pending ? "Menyimpan..." : "Simpan Draft"}</button>
            {stage === 4 && <button type="submit" name="intent" value="publish" disabled={pending} className="rounded bg-green-800 px-4 py-2 text-sm font-semibold text-white hover:bg-green-900 disabled:opacity-60">Publikasikan Audit</button>}
          </div>
        </div>
      </form>

      <aside aria-label="Ringkasan skor sementara" className="h-fit rounded-lg border border-gray-300 bg-gray-50 p-4 lg:sticky lg:top-4">
        <h2 className="text-lg font-bold">Skor Real-Time</h2>
        <p className="mt-3 text-sm text-gray-700">Skor total sementara</p>
        <p className="text-3xl font-extrabold">{score === null ? "–" : score.toFixed(2)}<span className="text-sm font-semibold text-gray-600">/100</span></p>
        <p className="mt-1 text-sm font-semibold">Status: {status ? status.replaceAll("_", " ") : "Belum dinilai"}</p>
        <ul className="mt-5 space-y-3">
          {zones.map((zone) => {
            const entries: ScoredItem[] = zone.indicators.flatMap((indicator) => {
              const current = statuses[indicator.id];
              return current ? [{ zoneId: zone.id, bobot: indicator.itemWeight, status: current }] : [];
            });
            return <li key={zone.id} className="border-t border-gray-300 pt-2 first:border-0 first:pt-0"><div className="flex justify-between gap-2 text-sm"><span>{zone.name}</span><strong>{scoreLabel(zoneScore(entries))}</strong></div></li>;
          })}
        </ul>
        <p className="mt-4 text-xs text-gray-600">{scoreItems.filter((item) => item.status !== "na").length} indikator dinilai · N/A tidak dihitung.</p>
      </aside>
    </div>
  );
}
