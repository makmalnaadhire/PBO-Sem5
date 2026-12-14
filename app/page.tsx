import { Suspense } from "react";
import { DirectoryFiltersForm } from "@/components/directory-filters";
import { Icon } from "@/components/icons";
import { InstitutionCard } from "@/components/institution-card";
import { FACILITY_KEYS } from "@/lib/facilities";
import { getDirectory, type DirectoryFilters } from "@/lib/institutions";
import { COMPLIANCE_VALUES, INSTITUTION_TYPES, type InstitutionType } from "@/lib/labels";
import type { Compliance } from "@/lib/scoring";
import { getCurrentUser } from "@/lib/dal";
import { prisma } from "@/lib/db";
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
  const [items, total] = await Promise.all([
    getDirectory(filters, user?.role === "public_user" ? user.id : null),
    prisma.institution.count({ where: { status_aktif: true } }),
  ]);

  return (
    <div className="grid gap-8 lg:grid-cols-[20rem_1fr]">
      <aside aria-labelledby="filter-title" className="h-fit rounded-card border border-border bg-surface p-card shadow-card lg:sticky lg:top-4">
        <DirectoryFiltersForm filters={filters} />
      </aside>

      <section aria-labelledby="hasil">
        <h2 id="hasil" className="text-2xl font-bold">
          <T id="Gedung Kampus Universitas Mulia" en="Universitas Mulia Campus Buildings" />
        </h2>
        <p className="mt-1 mb-5 text-base text-text-muted" aria-live="polite">
          <T id="Menampilkan" en="Showing" /> <strong className="font-bold text-text tabular-nums">{items.length}</strong> <T id="dari" en="of" /> <span className="tabular-nums">{total}</span> <T id="gedung" en="buildings" />
        </p>
        {items.length === 0 ? (
          <p className="rounded-card border border-dashed border-outline bg-surface p-8 text-center text-base text-text-muted">
            <T id="Tidak ada gedung yang cocok dengan pencarian atau filter Anda." en="No buildings match your search or filters." />
          </p>
        ) : (
          <ul className="grid gap-5 md:grid-cols-2">
            {items.map((item) => (
              <InstitutionCard key={item.id} item={item} viewer={user ? { role: user.role } : null} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

// Statistik hero: semua angka dihitung dari database, bukan dari mockup.
// "Laporan aktif" = laporan yang masih berjalan (menunggu, ditinjau, terjadwal).
async function HeroStats() {
  const [buildings, audited, activeReports] = await Promise.all([
    prisma.institution.count({ where: { status_aktif: true } }),
    prisma.institution.count({ where: { status_aktif: true, audits: { some: { status_audit: "published" } } } }),
    prisma.publicReport.count({ where: { status_laporan: { in: ["menunggu", "ditinjau", "terjadwal"] }, institution: { status_aktif: true } } }),
  ]);
  const stats = [
    { value: buildings, icon: "apartment" as const, id: "Gedung kampus", en: "Campus buildings", cls: "border-outline bg-surface text-text" },
    { value: audited, icon: "verified" as const, id: "Sudah diaudit", en: "Audited", cls: "border-status-memenuhi-border bg-status-memenuhi-bg text-status-memenuhi" },
    { value: activeReports, icon: "report" as const, id: "Laporan aktif", en: "Active reports", cls: "border-status-sebagian-border bg-status-sebagian-bg text-status-sebagian" },
  ];
  return (
    <dl className="grid grid-cols-3 gap-2 sm:gap-3">
      {stats.map((stat) => (
        <div key={stat.id} className={`flex flex-col gap-1 rounded-card border p-3 sm:p-4 ${stat.cls}`}>
          <dt className="order-2 flex items-start gap-1.5 text-sm leading-tight font-semibold sm:text-base">
            <Icon name={stat.icon} className="mt-px hidden size-5 sm:block" />
            <T id={stat.id} en={stat.en} />
          </dt>
          <dd className="order-1 text-3xl font-extrabold tabular-nums sm:text-4xl">{stat.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function HeroStatsFallback() {
  return (
    <p role="status" className="rounded-card border border-border bg-surface p-4 text-base text-text-muted">
      <T id="Memuat ringkasan..." en="Loading summary..." />
    </p>
  );
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main>
      <section aria-labelledby="hero-title" className="border-b border-border bg-brand-soft">
        <div className="mx-auto grid w-full max-w-6xl items-end gap-8 px-4 py-8 lg:grid-cols-12 lg:py-12">
          <div className="lg:col-span-7">
            <p className="text-base font-bold tracking-wide text-brand-ink">
              <T id="Studi kasus · Universitas Mulia Balikpapan" en="Case study · Universitas Mulia Balikpapan" />
            </p>
            <h1 id="hero-title" className="mt-2 text-3xl leading-tight font-extrabold tracking-tight text-balance text-brand-ink sm:text-4xl lg:text-5xl"><T id="Audit & Transparansi Aksesibilitas Infrastruktur Fisik — Universitas Mulia Balikpapan" en="Physical Infrastructure Accessibility Audit & Transparency — Universitas Mulia Balikpapan" /></h1>
            <p className="mt-4 max-w-prose text-lg text-text">
              <T id="Lihat kondisi aksesibilitas empat gedung kampus, hasil audit resmi, fasilitas, dan laporan kendala sebelum beraktivitas di Universitas Mulia Balikpapan." en="Explore accessibility conditions, official audit results, facilities, and reported barriers across four campus buildings at Universitas Mulia Balikpapan." />
            </p>
          </div>
          <div className="lg:col-span-5">
            <h2 className="sr-only"><T id="Ringkasan kampus" en="Campus summary" /></h2>
            <Suspense fallback={<HeroStatsFallback />}>
              <HeroStats />
            </Suspense>
          </div>
        </div>
      </section>
      <div className="mx-auto w-full max-w-6xl px-4 py-8">
        <Suspense fallback={<p role="status"><T id="Memuat direktori..." en="Loading directory..." /></p>}>
          <Directory searchParams={searchParams as SearchParams} />
        </Suspense>
      </div>
    </main>
  );
}
