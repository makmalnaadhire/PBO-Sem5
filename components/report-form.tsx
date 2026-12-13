"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { createPublicReport, type ReportActionState } from "@/app/actions/interactions";
import { reportSchema, type ReportFormFields } from "@/lib/report-schema";
import { Msg, T, useUiPreferences } from "@/components/ui-preferences";

const field = "mt-1 block w-full rounded border border-gray-500 bg-white px-3 py-2 text-sm";
const initialState: ReportActionState = {};

export function ReportForm({
  institutionId,
  zones,
}: {
  institutionId: number;
  zones: { id: number; nama: string }[];
}) {
  const [state, action, pending] = useActionState(createPublicReport, initialState);
  const { language } = useUiPreferences();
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
    <section id="form-laporan" aria-labelledby="judul-form-laporan" className="mt-6 rounded-lg border border-gray-300 bg-white p-5 shadow-sm">
      <h2 id="judul-form-laporan" className="text-xl font-bold"><T id="Laporkan Kendala Fisik" en="Report an Accessibility Barrier" /></h2>
      <p className="mt-1 text-sm text-gray-700"><T id="Laporan akan berstatus Menunggu Tinjauan sampai diperiksa auditor." en="Your report will remain Pending Review until an auditor reviews it." /></p>
      <form ref={formRef} action={action} onSubmit={validateBeforeSubmit} className="mt-4 space-y-4">
        <input type="hidden" name="institutionId" value={institutionId} />
        <div>
          <label htmlFor="report-zone" className="block text-sm font-semibold"><T id="Zona audit" en="Audit zone" /></label>
          <select id="report-zone" name="zoneId" required defaultValue="" className={field} aria-describedby={fieldErrors.zoneId ? "report-zone-error" : undefined}>
            <option value="" disabled><T id="Pilih zona fasilitas" en="Choose a facility zone" /></option>
            {zones.map((zone) => <option key={zone.id} value={zone.id}>{zone.nama}</option>)}
          </select>
          {fieldErrors.zoneId && <p id="report-zone-error" className="mt-1 text-sm text-red-800"><Msg text={fieldErrors.zoneId} /></p>}
        </div>
        <div>
          <label htmlFor="report-title" className="block text-sm font-semibold"><T id="Judul kendala" en="Barrier title" /></label>
          <input id="report-title" name="judul" required minLength={5} maxLength={200} className={field} aria-describedby={fieldErrors.judul ? "report-title-error" : undefined} />
          {fieldErrors.judul && <p id="report-title-error" className="mt-1 text-sm text-red-800"><Msg text={fieldErrors.judul} /></p>}
        </div>
        <div>
          <label htmlFor="report-location" className="block text-sm font-semibold"><T id="Detail lokasi (gedung/lantai)" en="Location details (building/floor)" /></label>
          <input id="report-location" name="lokasi" required minLength={2} maxLength={150} className={field} aria-describedby={fieldErrors.lokasi ? "report-location-error" : undefined} />
          {fieldErrors.lokasi && <p id="report-location-error" className="mt-1 text-sm text-red-800"><Msg text={fieldErrors.lokasi} /></p>}
        </div>
        <div>
          <label htmlFor="report-description" className="block text-sm font-semibold"><T id="Deskripsi kendala" en="Barrier description" /></label>
          <textarea id="report-description" name="deskripsi" required minLength={10} maxLength={3000} rows={4} className={field} aria-describedby={fieldErrors.deskripsi ? "report-description-error" : undefined} />
          {fieldErrors.deskripsi && <p id="report-description-error" className="mt-1 text-sm text-red-800"><Msg text={fieldErrors.deskripsi} /></p>}
        </div>
        <div>
          <label htmlFor="report-photo" className="block text-sm font-semibold"><T id="Foto bukti (JPG, PNG, atau WebP; maks. 5 MB)" en="Evidence photo (JPG, PNG, or WebP; max. 5 MB)" /></label>
          <input id="report-photo" name="foto" type="file" accept="image/jpeg,image/png,image/webp" required className="mt-1 block w-full text-sm" aria-describedby={fieldErrors.foto ? "report-photo-error" : undefined} />
          {fieldErrors.foto && <p id="report-photo-error" className="mt-1 text-sm text-red-800"><Msg text={fieldErrors.foto} /></p>}
        </div>
        {(state.error || fieldErrors.form) && <p role="alert" className="text-sm font-semibold text-red-800"><Msg text={state.error ?? fieldErrors.form} /></p>}
        {state.success && <p role="status" className="text-sm font-semibold text-green-900"><Msg text={state.success} /></p>}
        <button type="submit" disabled={pending} className="rounded bg-blue-800 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900 disabled:opacity-60">
          {pending ? (language === "en" ? "Sending report..." : "Mengirim laporan...") : (language === "en" ? "Submit Report" : "Kirim Laporan")}
        </button>
      </form>
    </section>
  );
}
