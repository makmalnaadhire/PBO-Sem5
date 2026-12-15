"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "./icons";
import { FACILITIES } from "@/lib/facilities";
import type { DirectoryFilters } from "@/lib/institutions";
import { COMPLIANCE_LABEL, COMPLIANCE_VALUES, INSTITUTION_TYPES, TYPE_LABEL } from "@/lib/labels";
import { COMPLIANCE_LABEL_EN, TYPE_LABEL_EN } from "@/lib/labels";
import { T, useUiPreferences, TOption } from "./ui-preferences";

const field = "mt-1 min-h-11 w-full rounded-control border border-outline bg-surface px-3 text-base";

export function DirectoryFiltersForm({ filters }: { filters: DirectoryFilters }) {
  const { language } = useUiPreferences();
  const activeCount = (filters.q ? 1 : 0) + (filters.jenis ? 1 : 0) + (filters.status ? 1 : 0) + filters.fasilitas.length;
  const active = activeCount > 0;
  // Di HP panel dilipat; di desktop (lg) selalu terbuka sebagai sidebar.
  const [open, setOpen] = useState(false);

  return (
    <>
      <h2 id="filter-title" className="text-lg font-bold">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="filter-panel"
          onClick={() => setOpen(!open)}
          className="flex min-h-11 w-full items-center justify-between gap-2 rounded-control text-left lg:hidden"
        >
          <span className="flex items-center gap-2">
            <Icon name="tune" className="size-5 text-brand-ink" />
            <T id="Cari & Filter" en="Search & Filters" />
            {active && <span className="rounded-pill border border-brand-ink bg-brand-soft px-2 py-0.5 text-sm font-bold text-brand-ink">{activeCount} <T id="aktif" en="active" /></span>}
          </span>
          <Icon name="expandMore" className={`size-6 ${open ? "rotate-180" : ""}`} />
        </button>
        <span className="hidden items-center gap-2 lg:flex">
          <Icon name="tune" className="size-5 text-brand-ink" />
          <T id="Cari & Filter" en="Search & Filters" />
        </span>
      </h2>
    <form id="filter-panel" method="get" action="/" role="search" aria-label={language === "en" ? "Search and filter campus buildings" : "Cari dan filter gedung kampus"} className={`${open ? "block" : "hidden"} mt-4 space-y-4 lg:block`}>
      <div>
        <label htmlFor="q" className="block text-base font-semibold">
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

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
        <div>
          <label htmlFor="jenis" className="block text-base font-semibold">
            <T id="Kategori gedung" en="Building category" />
          </label>
          <select id="jenis" name="jenis" defaultValue={filters.jenis} className={field}>
            <option value=""><TOption id="Semua kategori" en="All categories" /></option>
            {INSTITUTION_TYPES.map((t) => (
              <option key={t} value={t}>
                <TOption id={TYPE_LABEL[t]} en={TYPE_LABEL_EN[t]} />
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="status" className="block text-base font-semibold">
            <T id="Status kepatuhan" en="Compliance status" />
          </label>
          <select id="status" name="status" defaultValue={filters.status} className={field}>
            <option value=""><TOption id="Semua status" en="All statuses" /></option>
            {COMPLIANCE_VALUES.map((s) => (
              <option key={s} value={s}>
                <TOption id={COMPLIANCE_LABEL[s]} en={COMPLIANCE_LABEL_EN[s]} />
              </option>
            ))}
          </select>
        </div>
      </div>

      <fieldset>
        <legend className="text-base font-semibold"><T id="Fasilitas yang memenuhi standar" en="Facilities meeting standards" /></legend>
        <div className="mt-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1">
          {FACILITIES.map((f) => (
            <label key={f.key} className="-mx-2 flex min-h-11 cursor-pointer items-center gap-3 rounded-control px-2 text-base hover:bg-surface-muted">
              <input
                type="checkbox"
                name="fasilitas"
                value={f.key}
                defaultChecked={filters.fasilitas.includes(f.key)}
                className="size-5 shrink-0 accent-brand-ink"
              />
              <T id={f.label} en={f.labelEn} />
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap gap-3 border-t border-border pt-4">
        <button
          type="submit"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-control bg-brand px-5 text-base font-semibold text-on-brand hover:bg-brand-hover"
        >
          <Icon name="search" className="size-5" />
          <T id="Terapkan" en="Apply" />
        </button>
        {active && (
          <Link href="/" className="inline-flex min-h-11 items-center rounded-control border border-outline px-4 text-base font-semibold hover:bg-surface-muted">
            <T id="Atur ulang" en="Reset" />
          </Link>
        )}
      </div>
    </form>
    </>
  );
}
