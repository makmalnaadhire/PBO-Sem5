"use client";

import { useActionState, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  changeAuditorStatus,
  deleteCampusBuilding,
  deleteChecklistIndicator,
  moderatePublicReport,
  saveAuditZones,
  saveCampusBuilding,
  saveChecklistIndicator,
  setCampusBuildingActive,
  type AdminActionState,
} from "@/app/actions/admin";
import { Msg, T, useUiPreferences } from "@/components/ui-preferences";
import { TYPE_LABEL, TYPE_LABEL_EN, ZONE_STAGES, type InstitutionType } from "@/lib/labels";
import { localizeCampusText, pickLanguage, type Bilingual } from "@/lib/localization";

const initialState: AdminActionState = {};
const field = "mt-1 w-full rounded border border-gray-500 bg-white px-3 py-2 text-sm";
const button = "rounded border border-blue-800 px-3 py-1.5 text-sm font-semibold text-blue-800 hover:bg-blue-50 disabled:opacity-60";

export function CampusBuildingForm({
  building,
}: {
  building: null | { id: number; name: string; type: InstitutionType; location: string; address: string };
}) {
  const [state, action, pending] = useActionState(saveCampusBuilding, initialState);
  const { language } = useUiPreferences();
  return (
    <form action={action} className="grid gap-3 rounded-lg border border-gray-300 bg-white p-4 shadow-sm md:grid-cols-2">
      <input type="hidden" name="id" value={building?.id ?? ""} />
      <div><label htmlFor={`building-name-${building?.id ?? "new"}`} className="block text-sm font-semibold"><T id="Nama gedung" en="Building name" /></label><input id={`building-name-${building?.id ?? "new"}`} name="name" required minLength={2} maxLength={150} defaultValue={building?.name ?? ""} className={field} /></div>
      <div><label htmlFor={`building-type-${building?.id ?? "new"}`} className="block text-sm font-semibold"><T id="Kategori gedung" en="Building category" /></label><select id={`building-type-${building?.id ?? "new"}`} name="type" defaultValue={building?.type ?? "kampus"} className={field}>{(["sekolah", "kampus", "pelatihan", "layanan_publik"] as InstitutionType[]).map((type) => <option key={type} value={type}><T id={TYPE_LABEL[type]} en={TYPE_LABEL_EN[type]} /></option>)}</select></div>
      <div><label htmlFor={`building-location-${building?.id ?? "new"}`} className="block text-sm font-semibold"><T id="Lantai / area" en="Floor / area" /></label><input id={`building-location-${building?.id ?? "new"}`} name="location" required minLength={2} maxLength={150} defaultValue={building?.location ?? ""} className={field} placeholder={language === "en" ? "Example: 4 Floors · No Elevator (Stairs)" : "Contoh: 4 Lantai · Tanpa Lift (Tangga)"} /></div>
      <div><label htmlFor={`building-address-${building?.id ?? "new"}`} className="block text-sm font-semibold"><T id="Alamat kampus" en="Campus address" /></label><textarea id={`building-address-${building?.id ?? "new"}`} name="address" required minLength={5} maxLength={2000} rows={2} defaultValue={building?.address ?? "Universitas Mulia Balikpapan, Jl. Letjen Zaini Azhar Maulani No. 9, Damai Bahagia, Balikpapan Selatan"} className={field} /></div>
      <div className="md:col-span-2">
        {state.fieldErrors && Object.values(state.fieldErrors).map((message) => <p key={message} className="text-sm text-red-800"><Msg text={message} /></p>)}
        {state.error && <p role="alert" className="text-sm text-red-800"><Msg text={state.error} /></p>}
        {state.success && <p role="status" className="mb-2 text-sm font-semibold text-green-900"><Msg text={state.success} /></p>}
        <button type="submit" disabled={pending} className={button}>{pending ? <T id="Menyimpan..." en="Saving..." /> : building ? <T id="Simpan Perubahan" en="Save Changes" /> : <T id="Tambah Gedung" en="Add Building" />}</button>
      </div>
    </form>
  );
}

function AdminCommandForm({
  action,
  fields,
  label,
  confirmMessage,
  danger = false,
}: {
  action: (formData: FormData) => Promise<AdminActionState>;
  fields: { name: string; value: string | number }[];
  label: ReactNode;
  confirmMessage?: Bilingual;
  danger?: boolean;
}) {
  const { language } = useUiPreferences();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<AdminActionState>({});

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (confirmMessage && !window.confirm(pickLanguage(confirmMessage, language))) return;
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await action(data);
      setMessage(result);
      if (result.success) router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="inline-flex flex-col items-start gap-1">
      {fields.map((field) => <input key={field.name} type="hidden" name={field.name} value={field.value} />)}
      <button type="submit" disabled={pending} className={`${button} ${danger ? "border-red-800 text-red-800 hover:bg-red-50" : ""}`}>{pending ? <T id="Memproses..." en="Working..." /> : label}</button>
      {message.error && <span role="alert" className="text-xs text-red-800"><Msg text={message.error} /></span>}
      {message.success && <span role="status" className="text-xs text-green-900"><Msg text={message.success} /></span>}
    </form>
  );
}

export function CampusBuildingActions({ id, active }: { id: number; active: boolean }) {
  return (
    <div className="flex flex-wrap items-start gap-2">
      <AdminCommandForm action={setCampusBuildingActive} fields={[{ name: "id", value: id }, { name: "active", value: String(!active) }]} label={active ? <T id="Nonaktifkan" en="Deactivate" /> : <T id="Aktifkan" en="Activate" />} />
      <AdminCommandForm action={deleteCampusBuilding} fields={[{ name: "id", value: id }]} label={<T id="Hapus" en="Delete" />} danger confirmMessage={{ id: "Hapus gedung ini? Penghapusan hanya berhasil bila belum ada audit, laporan, atau simpanan yang merujuk kepadanya.", en: "Delete this building? Deletion only succeeds if no audit, report, or bookmark refers to it." }} />
    </div>
  );
}

export function AuditZonesForm({ zones }: { zones: { id: number; name: string; description: string; weight: number; stage: number }[] }) {
  const [state, action, pending] = useActionState(saveAuditZones, initialState);
  return (
    <form action={action} className="space-y-4 rounded-lg border border-gray-300 bg-white p-4 shadow-sm">
      <p className="text-sm text-gray-700"><T id="Bobot zona harus berjumlah tepat 100%. Gunakan hapus hanya untuk zona yang belum dipakai indikator atau laporan." en="Zone weights must total 100%. A zone can be removed only if no indicator or report uses it." /></p>
      <div className="space-y-3">
        {zones.map((zone) => (
          <fieldset key={zone.id} className="grid gap-3 rounded border border-gray-300 p-3 md:grid-cols-[1fr_1fr_7rem_7rem_auto]">
            <input type="hidden" name="zoneId" value={zone.id} />
            <div><label htmlFor={`zone-name-${zone.id}`} className="block text-xs font-semibold"><T id="Nama zona" en="Zone name" /></label><input id={`zone-name-${zone.id}`} name={`zoneName-${zone.id}`} defaultValue={zone.name} required maxLength={100} className={field} /></div>
            <div><label htmlFor={`zone-description-${zone.id}`} className="block text-xs font-semibold"><T id="Deskripsi" en="Description" /></label><input id={`zone-description-${zone.id}`} name={`zoneDescription-${zone.id}`} defaultValue={zone.description} maxLength={2000} className={field} /></div>
            <div><label htmlFor={`zone-weight-${zone.id}`} className="block text-xs font-semibold"><T id="Bobot (%)" en="Weight (%)" /></label><input id={`zone-weight-${zone.id}`} name={`zoneWeight-${zone.id}`} type="number" min="0.01" max="100" step="0.01" defaultValue={zone.weight} required className={field} /></div>
            <div><label htmlFor={`zone-stage-${zone.id}`} className="block text-xs font-semibold"><T id="Tahap (2–4)" en="Stage (2–4)" /></label><select id={`zone-stage-${zone.id}`} name={`zoneStage-${zone.id}`} defaultValue={zone.stage} className={field}>{ZONE_STAGES.map((stage) => <option key={stage} value={stage}>{stage}</option>)}</select></div>
            <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" name="deleteZoneId" value={zone.id} className="size-4" /><T id="Hapus zona" en="Delete zone" /></label>
          </fieldset>
        ))}
      </div>
      <fieldset className="grid gap-3 rounded border border-blue-300 bg-blue-50 p-3 md:grid-cols-[1fr_1fr_7rem_7rem]">
        <legend className="px-1 text-sm font-bold"><T id="Tambah zona baru (opsional)" en="Add a new zone (optional)" /></legend>
        <div><label htmlFor="new-zone-name" className="block text-xs font-semibold"><T id="Nama zona" en="Zone name" /></label><input id="new-zone-name" name="newZoneName" maxLength={100} className={field} /></div>
        <div><label htmlFor="new-zone-description" className="block text-xs font-semibold"><T id="Deskripsi" en="Description" /></label><input id="new-zone-description" name="newZoneDescription" maxLength={2000} className={field} /></div>
        <div><label htmlFor="new-zone-weight" className="block text-xs font-semibold"><T id="Bobot (%)" en="Weight (%)" /></label><input id="new-zone-weight" name="newZoneWeight" type="number" min="0.01" max="100" step="0.01" className={field} /></div>
        <div><label htmlFor="new-zone-stage" className="block text-xs font-semibold"><T id="Tahap (2–4)" en="Stage (2–4)" /></label><select id="new-zone-stage" name="newZoneStage" defaultValue="2" className={field}>{ZONE_STAGES.map((stage) => <option key={stage} value={stage}>{stage}</option>)}</select></div>
      </fieldset>
      {state.error && <p role="alert" className="text-sm text-red-800"><Msg text={state.error} /></p>}
      {state.fieldErrors && [...new Set(Object.values(state.fieldErrors))].map((message) => <p key={message} role="alert" className="text-sm text-red-800"><Msg text={message} /></p>)}
      {state.success && <p role="status" className="text-sm font-semibold text-green-900"><Msg text={state.success} /></p>}
      <button type="submit" disabled={pending} className="rounded bg-blue-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{pending ? <T id="Menyimpan..." en="Saving..." /> : <T id="Simpan Zona & Bobot" en="Save Zones & Weights" />}</button>
    </form>
  );
}

export function IndicatorForm({
  zones,
  indicator,
}: {
  zones: { id: number; name: string }[];
  indicator?: { id: number; zoneId: number; name: string; description: string; weight: number; active: boolean };
}) {
  const [state, action, pending] = useActionState(saveChecklistIndicator, initialState);
  const { language } = useUiPreferences();
  return (
    <form action={action} className="grid gap-2 rounded border border-gray-300 p-3 md:grid-cols-[8rem_1.2fr_1fr_6rem_auto]">
      <input type="hidden" name="id" value={indicator?.id ?? ""} />
      <div><label htmlFor={`indicator-zone-${indicator?.id ?? "new"}`} className="block text-xs font-semibold"><T id="Zona" en="Zone" /></label><select id={`indicator-zone-${indicator?.id ?? "new"}`} name="zoneId" defaultValue={indicator?.zoneId ?? zones[0]?.id} className={field}>{zones.map((zone) => <option key={zone.id} value={zone.id}>{localizeCampusText(zone.name, language)}</option>)}</select></div>
      <div><label htmlFor={`indicator-name-${indicator?.id ?? "new"}`} className="block text-xs font-semibold"><T id="Nama indikator" en="Indicator name" /></label><input id={`indicator-name-${indicator?.id ?? "new"}`} name="name" required minLength={2} maxLength={150} defaultValue={indicator?.name ?? ""} className={field} /></div>
      <div><label htmlFor={`indicator-description-${indicator?.id ?? "new"}`} className="block text-xs font-semibold"><T id="Deskripsi" en="Description" /></label><input id={`indicator-description-${indicator?.id ?? "new"}`} name="description" maxLength={2000} defaultValue={indicator?.description ?? ""} className={field} /></div>
      <div><label htmlFor={`indicator-weight-${indicator?.id ?? "new"}`} className="block text-xs font-semibold"><T id="Bobot" en="Weight" /></label><input id={`indicator-weight-${indicator?.id ?? "new"}`} name="weight" type="number" min="0.01" max="100" step="0.01" required defaultValue={indicator?.weight ?? ""} className={field} /></div>
      <div className="flex items-center gap-2 self-end pb-2"><input id={`indicator-active-${indicator?.id ?? "new"}`} type="checkbox" name="active" defaultChecked={indicator?.active ?? true} className="size-4" /><label htmlFor={`indicator-active-${indicator?.id ?? "new"}`} className="text-xs font-semibold"><T id="Aktif" en="Active" /></label></div>
      <div className="md:col-span-5">
        {state.error && <p role="alert" className="mb-2 text-sm text-red-800"><Msg text={state.error} /></p>}
        {state.fieldErrors && Object.values(state.fieldErrors).map((message) => <p key={message} className="text-sm text-red-800"><Msg text={message} /></p>)}
        {state.success && <p role="status" className="mb-2 text-sm text-green-900"><Msg text={state.success} /></p>}
        <button type="submit" disabled={pending} className={button}>{indicator ? <T id="Simpan Indikator" en="Save Indicator" /> : <T id="Tambah Indikator" en="Add Indicator" />}</button>
      </div>
    </form>
  );
}

export function DeleteIndicatorButton({ id }: { id: number }) {
  return <AdminCommandForm action={deleteChecklistIndicator} fields={[{ name: "id", value: id }]} label={<T id="Hapus" en="Delete" />} danger confirmMessage={{ id: "Hapus indikator ini? Penghapusan hanya berhasil bila indikator belum pernah digunakan dalam audit.", en: "Delete this indicator? Deletion only succeeds if it has never been used in an audit." }} />;
}

export function AuditorDecision({ id, status }: { id: number; status: "active" | "rejected" }) {
  return <AdminCommandForm action={changeAuditorStatus} fields={[{ name: "id", value: id }, { name: "status", value: status }]} label={status === "active" ? <T id="Setujui" en="Approve" /> : <T id="Tolak" en="Reject" />} danger={status === "rejected"} confirmMessage={status === "rejected" ? { id: "Tolak pendaftaran auditor ini?", en: "Reject this auditor registration?" } : undefined} />;
}

export function ReportModeration({ id, archived }: { id: number; archived: boolean }) {
  return <AdminCommandForm action={moderatePublicReport} fields={[{ name: "id", value: id }, { name: "intent", value: archived ? "restore" : "archive" }]} label={archived ? <T id="Pulihkan" en="Restore" /> : <T id="Arsipkan" en="Archive" />} danger={!archived} confirmMessage={archived ? undefined : { id: "Arsipkan laporan ini sebagai spam atau laporan yang tidak relevan?", en: "Archive this report as spam or irrelevant?" }} />;
}
