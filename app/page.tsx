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
      <aside className="h-fit rounded-lg border border-gray-300 bg-gray-50 p-4 lg:sticky lg:top-4">
        <h2 className="mb-3 text-lg font-bold"><T id="Cari & Filter" en="Search & Filters" /></h2>
        <DirectoryFiltersForm filters={filters} />
      </aside>

      <section aria-labelledby="hasil">
        <h2 id="hasil" className="text-lg font-bold">
          <T id="Gedung Kampus Universitas Mulia" en="Universitas Mulia Campus Buildings" />
        </h2>
        <p className="mb-4 text-sm text-gray-700" role="status">
          {items.length} <T id="gedung ditemukan" en="buildings found" />
        </p>
        {items.length === 0 ? (
          <p className="rounded-lg border border-dashed border-gray-400 p-8 text-center text-gray-700">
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
      <section className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight"><T id="Audit & Transparansi Aksesibilitas Infrastruktur Fisik — Universitas Mulia Balikpapan" en="Physical Infrastructure Accessibility Audit & Transparency — Universitas Mulia Balikpapan" /></h1>
        <p className="mt-2 max-w-2xl text-gray-700">
          <T id="Lihat kondisi aksesibilitas empat gedung kampus, hasil audit resmi, fasilitas, dan laporan kendala sebelum beraktivitas di Universitas Mulia Balikpapan." en="Explore accessibility conditions, official audit results, facilities, and reported barriers across four campus buildings at Universitas Mulia Balikpapan." />
        </p>
      </section>
      <Suspense fallback={<p role="status"><T id="Memuat direktori..." en="Loading directory..." /></p>}>
        <Directory searchParams={searchParams as SearchParams} />
      </Suspense>
    </main>
  );
}
