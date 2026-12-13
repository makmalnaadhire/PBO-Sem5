"use client";

import Link from "next/link";
import { FACILITIES } from "@/lib/facilities";
import type { DirectoryFilters } from "@/lib/institutions";
import { COMPLIANCE_LABEL, COMPLIANCE_VALUES, INSTITUTION_TYPES, TYPE_LABEL } from "@/lib/labels";
import { COMPLIANCE_LABEL_EN, TYPE_LABEL_EN } from "@/lib/labels";
import { T, useUiPreferences } from "./ui-preferences";

const field = "mt-1 w-full rounded border border-gray-500 bg-white px-3 py-2 text-sm";

export function DirectoryFiltersForm({ filters }: { filters: DirectoryFilters }) {
  const { language } = useUiPreferences();
  const active = !!(filters.q || filters.jenis || filters.status || filters.fasilitas.length);

  return (
    <form method="get" action="/" role="search" aria-label={language === "en" ? "Search and filter campus buildings" : "Cari dan filter gedung kampus"} className="space-y-4">
      <div>
        <label htmlFor="q" className="block text-sm font-semibold">
          <T id="Cari nama gedung, kategori, lantai, atau area" en="Search building, category, floor, or area" />
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={filters.q}
          placeholder={language === "en" ? "Example: FIKOM, FEB, ChengHo, Teknik" : "Contoh: FIKOM, FEB, ChengHo, Teknik"}
          className={field}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="jenis" className="block text-sm font-semibold">
            <T id="Kategori gedung" en="Building category" />
          </label>
          <select id="jenis" name="jenis" defaultValue={filters.jenis} className={field}>
            <option value=""><T id="Semua kategori" en="All categories" /></option>
            {INSTITUTION_TYPES.map((t) => (
              <option key={t} value={t}>
                <T id={TYPE_LABEL[t]} en={TYPE_LABEL_EN[t]} />
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="status" className="block text-sm font-semibold">
            <T id="Status kepatuhan" en="Compliance status" />
          </label>
          <select id="status" name="status" defaultValue={filters.status} className={field}>
            <option value=""><T id="Semua status" en="All statuses" /></option>
            {COMPLIANCE_VALUES.map((s) => (
              <option key={s} value={s}>
                <T id={COMPLIANCE_LABEL[s]} en={COMPLIANCE_LABEL_EN[s]} />
              </option>
            ))}
          </select>
        </div>
      </div>

      <fieldset>
        <legend className="text-sm font-semibold"><T id="Fasilitas yang memenuhi standar" en="Facilities meeting standards" /></legend>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {FACILITIES.map((f) => (
            <label key={f.key} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="fasilitas"
                value={f.key}
                defaultChecked={filters.fasilitas.includes(f.key)}
                className="size-4"
              />
              {language === "en" ? f.labelEn : f.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          className="rounded bg-blue-800 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900"
        >
          <T id="Terapkan" en="Apply" />
        </button>
        {active && (
          <Link href="/" className="rounded border border-gray-700 px-4 py-2 text-sm font-semibold hover:bg-gray-100">
            <T id="Atur ulang" en="Reset" />
          </Link>
        )}
      </div>
    </form>
  );
}
