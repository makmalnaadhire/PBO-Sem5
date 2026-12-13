import Link from "next/link";
import { FACILITIES } from "@/lib/facilities";
import type { DirectoryFilters } from "@/lib/institutions";
import { COMPLIANCE_LABEL, COMPLIANCE_VALUES, INSTITUTION_TYPES, TYPE_LABEL } from "@/lib/labels";

const field = "mt-1 w-full rounded border border-gray-500 bg-white px-3 py-2 text-sm";

export function DirectoryFiltersForm({ filters }: { filters: DirectoryFilters }) {
  const active = !!(filters.q || filters.jenis || filters.status || filters.fasilitas.length);

  return (
    <form method="get" action="/" role="search" aria-label="Cari dan filter institusi" className="space-y-4">
      <div>
        <label htmlFor="q" className="block text-sm font-semibold">
          Cari nama, jenis, atau wilayah
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={filters.q}
          placeholder="Contoh: Balikpapan Selatan, kampus, SMAN 1"
          className={field}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="jenis" className="block text-sm font-semibold">
            Jenis institusi
          </label>
          <select id="jenis" name="jenis" defaultValue={filters.jenis} className={field}>
            <option value="">Semua jenis</option>
            {INSTITUTION_TYPES.map((t) => (
              <option key={t} value={t}>
                {TYPE_LABEL[t]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="status" className="block text-sm font-semibold">
            Status kepatuhan
          </label>
          <select id="status" name="status" defaultValue={filters.status} className={field}>
            <option value="">Semua status</option>
            {COMPLIANCE_VALUES.map((s) => (
              <option key={s} value={s}>
                {COMPLIANCE_LABEL[s]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <fieldset>
        <legend className="text-sm font-semibold">Fasilitas yang memenuhi standar</legend>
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
              {f.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          className="rounded bg-blue-800 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900"
        >
          Terapkan
        </button>
        {active && (
          <Link href="/" className="rounded border border-gray-700 px-4 py-2 text-sm font-semibold hover:bg-gray-100">
            Atur ulang
          </Link>
        )}
      </div>
    </form>
  );
}
