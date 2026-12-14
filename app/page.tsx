import { Suspense } from "react";
import { DirectoryFiltersForm } from "@/components/directory-filters";
import { InstitutionCard } from "@/components/institution-card";
import { FACILITY_KEYS } from "@/lib/facilities";
import { getDirectory, type DirectoryFilters } from "@/lib/institutions";
import { COMPLIANCE_VALUES, INSTITUTION_TYPES, type InstitutionType } from "@/lib/labels";
import type { Compliance } from "@/lib/scoring";
import { getCurrentUser } from "@/lib/dal";
import { T } from "@/components/ui-preferences";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function parseFilters(raw: Record<string, string | string[] | undefined>): DirectoryFilters {
  const jenis = first(raw.jenis);
  const status = first(raw.status);
  const fasilitas = ([] as string[]).concat(raw.fasilitas ?? []).filter((f) => FACILITY_KEYS.includes(f));
  return {
    q: first(raw.q).slice(0, 100),
    jenis: INSTITUTION_TYPES.includes(jenis as InstitutionType) ? (jenis as InstitutionType) : "",
    status: COMPLIANCE_VALUES.includes(status as Compliance) ? (status as Compliance) : "",
    fasilitas,
  };
}

async function Directory({ searchParams }: { searchParams: SearchParams }) {
  const filters = parseFilters(await searchParams);
  const user = await getCurrentUser();
  const items = await getDirectory(filters, user?.role === "public_user" ? user.id : null);

  return (
    <div className="grid gap-8 lg:grid-cols-[20rem_1fr]">
      <aside className="h-fit rounded-card border border-border bg-surface p-card shadow-card lg:sticky lg:top-4">
        <h2 className="mb-3 text-lg font-bold"><T id="Cari & Filter" en="Search & Filters" /></h2>
        <DirectoryFiltersForm filters={filters} />
      </aside>

      <section aria-labelledby="hasil">
        <h2 id="hasil" className="text-xl font-bold">
          <T id="Gedung Kampus Universitas Mulia" en="Universitas Mulia Campus Buildings" />
        </h2>
        <p className="mt-1 mb-4 text-sm text-text-muted" role="status">
          {items.length} <T id="gedung ditemukan" en="buildings found" />
        </p>
        {items.length === 0 ? (
          <p className="rounded-card border border-dashed border-border-strong bg-surface p-8 text-center text-text-muted">
            <T id="Tidak ada gedung yang cocok dengan pencarian atau filter Anda." en="No buildings match your search or filters." />
          </p>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {items.map((item) => (
              <InstitutionCard key={item.id} item={item} viewer={user ? { role: user.role } : null} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <section aria-labelledby="hero-title" className="mb-8 rounded-panel border border-border border-l-8 border-l-brand-ink bg-surface px-5 py-6 shadow-card sm:px-8 sm:py-7">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-brand-ink">
          <T id="Studi kasus · Universitas Mulia Balikpapan" en="Case study · Universitas Mulia Balikpapan" />
        </p>
        <h1 id="hero-title" className="mt-2 max-w-4xl text-2xl leading-tight font-extrabold tracking-tight text-balance sm:text-3xl"><T id="Audit & Transparansi Aksesibilitas Infrastruktur Fisik — Universitas Mulia Balikpapan" en="Physical Infrastructure Accessibility Audit & Transparency — Universitas Mulia Balikpapan" /></h1>
        <p className="mt-3 max-w-2xl text-text-muted">
          <T id="Lihat kondisi aksesibilitas empat gedung kampus, hasil audit resmi, fasilitas, dan laporan kendala sebelum beraktivitas di Universitas Mulia Balikpapan." en="Explore accessibility conditions, official audit results, facilities, and reported barriers across four campus buildings at Universitas Mulia Balikpapan." />
        </p>
        <ul className="mt-5 flex flex-wrap gap-2 text-sm font-semibold text-text">
          <li className="inline-flex items-center gap-2 rounded-pill border border-border bg-surface-muted px-3 py-1.5">
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4 shrink-0 text-brand-ink" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 17h14M5 17V8l5-4 5 4v9M8.5 17v-4h3v4" /></svg>
            <T id="4 gedung bertingkat" en="4 multi-storey buildings" />
          </li>
          <li className="inline-flex items-center gap-2 rounded-pill border border-border bg-surface-muted px-3 py-1.5">
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4 shrink-0 text-brand-ink" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 4h8v13H6zM8.5 8l1 1 2-2M8.5 12.5h3" /></svg>
            <T id="Checklist audit 4 tahap berbobot" en="Weighted 4-step audit checklist" />
          </li>
          <li className="inline-flex items-center gap-2 rounded-pill border border-border bg-surface-muted px-3 py-1.5">
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4 shrink-0 text-brand-ink" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h12v9H9l-3 3v-3H4z" /></svg>
            <T id="Laporan kendala dari pengguna kampus" en="Barrier reports from campus users" />
          </li>
        </ul>
      </section>
      <Suspense fallback={<p role="status"><T id="Memuat direktori..." en="Loading directory..." /></p>}>
        <Directory searchParams={searchParams as SearchParams} />
      </Suspense>
    </main>
  );
}
