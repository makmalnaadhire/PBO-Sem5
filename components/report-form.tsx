"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { createPublicReport, type ReportActionState } from "@/app/actions/interactions";
import { reportSchema, type ReportFormFields } from "@/lib/report-schema";
import { Icon } from "@/components/icons";
import { Msg, T, TOption, LocalizedTextOption } from "@/components/ui-preferences";

const field = "mt-1.5 block min-h-11 w-full rounded-control border border-outline bg-surface px-3 py-2 text-base aria-invalid:border-danger aria-invalid:border-2";
const label = "block text-base font-semibold";
const fieldError = "mt-1.5 flex items-start gap-1.5 text-base font-medium text-danger";
const initialState: ReportActionState = {};

export function ReportForm({
  institutionId,
  zones,
}: {
  institutionId: number;
  zones: { id: number; nama: string }[];
}) {
  const [state, action, pending] = useActionState(createPublicReport, initialState);
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});
  const formRef = useRef<HTMLFormElement>(null);

  // clientErrors sudah dikosongkan di validateBeforeSubmit sebelum form terkirim,
  // jadi effect ini cukup me-reset isi form (DOM) setelah laporan berhasil.
  useEffect(() => {
    if (state.success) formRef.current?.reset();
  }, [state]);

  function validateBeforeSubmit(event: React.FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget);
    const input: ReportFormFields = {
      institutionId: String(formData.get("institutionId") ?? ""),
      zoneId: String(formData.get("zoneId") ?? ""),
      judul: String(formData.get("judul") ?? ""),
      lokasi: String(formData.get("lokasi") ?? ""),
      deskripsi: String(formData.get("deskripsi") ?? ""),
      foto: formData.get("foto") as File,
    };
    const parsed = reportSchema.safeParse(input);
    if (parsed.success) {
      setClientErrors({});
      return;
    }

    event.preventDefault();
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!errors[key]) errors[key] = issue.message;
    }
    setClientErrors(errors);
  }

  const fieldErrors = { ...state.fieldErrors, ...clientErrors };

  return (
    <section id="form-laporan" aria-labelledby="judul-form-laporan" className="mt-8 scroll-mt-4 overflow-hidden rounded-card border border-border bg-surface shadow-card">
      <div className="flex items-center gap-3 border-b-4 border-accent bg-brand-strong px-card py-4 text-on-brand sm:px-6">
        <Icon name="report" className="size-6" />
        <h2 id="judul-form-laporan" className="text-xl font-bold"><T id="Laporkan Kendala Fisik" en="Report an Accessibility Barrier" /></h2>
      </div>
      <div className="p-card sm:p-6">
      <p className="max-w-2xl text-base text-text-muted"><T id="Laporan akan berstatus Menunggu Tinjauan sampai diperiksa auditor." en="Your report will remain Pending Review until an auditor reviews it." /></p>
      <form ref={formRef} action={action} onSubmit={validateBeforeSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
        <input type="hidden" name="institutionId" value={institutionId} />
        <div>
          <label htmlFor="report-zone" className={label}><T id="Zona audit" en="Audit zone" /></label>
          <select id="report-zone" name="zoneId" required defaultValue="" className={field} aria-invalid={fieldErrors.zoneId ? true : undefined} aria-describedby={fieldErrors.zoneId ? "report-zone-error" : undefined}>
            <option value="" disabled><TOption id="Pilih zona fasilitas" en="Choose a facility zone" /></option>
            {zones.map((zone) => <option key={zone.id} value={zone.id}><LocalizedTextOption text={zone.nama} /></option>)}
          </select>
          {fieldErrors.zoneId && <p id="report-zone-error" className={fieldError}><Icon name="warning" className="mt-0.5 size-4" /><Msg text={fieldErrors.zoneId} /></p>}
        </div>
        <div>
          <label htmlFor="report-title" className={label}><T id="Judul kendala" en="Barrier title" /></label>
          <input id="report-title" name="judul" required minLength={5} maxLength={200} className={field} aria-invalid={fieldErrors.judul ? true : undefined} aria-describedby={fieldErrors.judul ? "report-title-error" : undefined} />
          {fieldErrors.judul && <p id="report-title-error" className={fieldError}><Icon name="warning" className="mt-0.5 size-4" /><Msg text={fieldErrors.judul} /></p>}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="report-location" className={label}><T id="Detail lokasi (gedung/lantai)" en="Location details (building/floor)" /></label>
          <input id="report-location" name="lokasi" required minLength={2} maxLength={150} className={field} aria-invalid={fieldErrors.lokasi ? true : undefined} aria-describedby={fieldErrors.lokasi ? "report-location-error" : undefined} />
          {fieldErrors.lokasi && <p id="report-location-error" className={fieldError}><Icon name="warning" className="mt-0.5 size-4" /><Msg text={fieldErrors.lokasi} /></p>}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="report-description" className={label}><T id="Deskripsi kendala" en="Barrier description" /></label>
          <textarea id="report-description" name="deskripsi" required minLength={10} maxLength={3000} rows={4} className={field} aria-invalid={fieldErrors.deskripsi ? true : undefined} aria-describedby={fieldErrors.deskripsi ? "report-description-error" : undefined} />
          {fieldErrors.deskripsi && <p id="report-description-error" className={fieldError}><Icon name="warning" className="mt-0.5 size-4" /><Msg text={fieldErrors.deskripsi} /></p>}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="report-photo" className="flex items-center gap-2 text-base font-semibold"><Icon name="addPhoto" className="size-5 text-brand-ink" /><T id="Foto bukti (JPG, PNG, atau WebP; maks. 5 MB)" en="Evidence photo (JPG, PNG, or WebP; max. 5 MB)" /></label>
          <input id="report-photo" name="foto" type="file" accept="image/jpeg,image/png,image/webp" required className="mt-1.5 block w-full rounded-control border border-dashed border-outline bg-surface-muted p-3 text-base text-text-muted file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-control file:border file:border-outline file:bg-surface file:px-4 file:text-base file:font-semibold file:text-text hover:file:bg-brand-soft" aria-invalid={fieldErrors.foto ? true : undefined} aria-describedby={fieldErrors.foto ? "report-photo-error" : undefined} />
          {fieldErrors.foto && <p id="report-photo-error" className={fieldError}><Icon name="warning" className="mt-0.5 size-4" /><Msg text={fieldErrors.foto} /></p>}
        </div>
        {(state.error || fieldErrors.form) && <p role="alert" className="flex items-start gap-2 rounded-control border border-status-gagal-border bg-status-gagal-bg px-3 py-2.5 text-base font-semibold text-status-gagal sm:col-span-2"><Icon name="warning" className="mt-0.5 size-4" /><Msg text={state.error ?? fieldErrors.form} /></p>}
        {state.success && <p role="status" className="flex items-start gap-2 rounded-control border border-status-memenuhi-border bg-status-memenuhi-bg px-3 py-2.5 text-base font-semibold text-status-memenuhi sm:col-span-2"><Icon name="checkCircle" className="mt-0.5 size-4" /><Msg text={state.success} /></p>}
        <div className="border-t border-border pt-4 sm:col-span-2">
          <button type="submit" disabled={pending} className="inline-flex min-h-11 items-center gap-1.5 rounded-control bg-brand px-5 text-base font-semibold text-on-brand hover:bg-brand-hover disabled:opacity-60">
            <Icon name="publish" className="size-5" />
            {pending ? <T id="Mengirim laporan..." en="Sending report..." /> : <T id="Kirim Laporan" en="Submit Report" />}
          </button>
        </div>
      </form>
      </div>
    </section>
  );
}
