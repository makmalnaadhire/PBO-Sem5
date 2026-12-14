import Link from "next/link";
import { Suspense } from "react";
import { InstitutionCard } from "@/components/institution-card";
import { Icon } from "@/components/icons";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { availableFacilities } from "@/lib/facilities";
import type { DirectoryItem } from "@/lib/institutions";
import { T } from "@/components/ui-preferences";

async function SavedInstitutions() {
  const user = await requireRole(["public_user"], "/saved");
  const saved = await prisma.savedInstitution.findMany({
    where: { id_user: user.id },
    include: {
      institution: {
        include: {
          audits: {
            where: { status_audit: "published" },
            orderBy: { published_at: "desc" },
            take: 1,
            include: { responses: { include: { indicator: true } } },
          },
        },
      },
    },
    orderBy: { created_at: "desc" },
  });

  // Bentuk data sama dengan direktori beranda agar kartu & StatusBadge-nya identik.
  const items = saved.map<DirectoryItem>(({ institution: r }) => {
    const audit = r.audits[0];
    return {
      id: r.id_institution,
      nama: r.nama_institusi,
      jenis: r.jenis_institusi,
      wilayah: r.lokasi_wilayah,
      skor: Number(r.skor_terakhir),
      status: r.status_kepatuhan,
      audited: !!audit,
      auditTerakhir: audit?.published_at ?? null,
      fasilitas: audit ? availableFacilities(audit.responses) : [],
      saved: true,
    };
  });

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl"><T id="Gedung Kampus Tersimpan" en="Saved Campus Buildings" /></h1>
      <p className="mt-2 text-base text-text-muted"><T id="Daftar gedung kampus yang Anda simpan untuk memantau informasi auditnya." en="Campus buildings saved to monitor audit updates." /></p>
      {items.length === 0 ? (
        <EmptyState>
          <T id="Belum ada gedung tersimpan. Simpan gedung dari direktori atau halaman detailnya." en="No saved buildings yet. Save one from the directory or its detail page." />
        </EmptyState>
      ) : (
        <>
        <h2 className="sr-only"><T id="Daftar gedung tersimpan" en="Saved building list" /></h2>
        <ul className="mt-6 grid gap-5 md:grid-cols-2">
          {items.map((item) => <InstitutionCard key={item.id} item={item} viewer={{ role: user.role }} />)}
        </ul>
        </>
      )}
    </main>
  );
}

function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-6 rounded-card border border-dashed border-outline bg-surface p-8 text-center text-base text-text-muted">
      <Icon name="bookmark" className="mx-auto size-8 text-brand-ink" />
      <p className="mt-2">{children}</p>
      <Link href="/" className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-control bg-brand px-4 text-base font-semibold text-on-brand hover:bg-brand-hover">
        <T id="Lihat gedung kampus" en="Browse campus buildings" />
        <Icon name="arrowForward" className="size-5" />
      </Link>
    </div>
  );
}

export default function SavedPage() {
  return <Suspense fallback={<main className="mx-auto max-w-6xl px-4 py-8"><p role="status"><T id="Memuat gedung tersimpan..." en="Loading saved buildings..." /></p></main>}><SavedInstitutions /></Suspense>;
}
