import Link from "next/link";
import { Suspense } from "react";
import { ComplianceBadge } from "@/components/compliance";
import { SavedInstitutionButton } from "@/components/saved-institution-button";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { formatDate, formatScore, TYPE_LABEL } from "@/lib/labels";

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
          },
        },
      },
    },
    orderBy: { created_at: "desc" },
  });

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-extrabold">Institusi Tersimpan</h1>
      <p className="mt-1 text-sm text-gray-700">Daftar institusi yang Anda simpan untuk memantau informasi auditnya.</p>
      {saved.length === 0 ? (
        <p className="mt-6 rounded-lg border border-dashed border-gray-400 p-8 text-center text-gray-700">
          Belum ada institusi tersimpan. Simpan institusi dari direktori atau halaman detailnya.
        </p>
      ) : (
        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {saved.map(({ institution }) => {
            const audit = institution.audits[0];
            return (
              <li key={institution.id_institution} className="rounded-lg border border-gray-300 bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-600">{TYPE_LABEL[institution.jenis_institusi]}</p>
                    <h2 className="mt-1 text-lg font-bold">
                      <Link href={`/institutions/${institution.id_institution}`} className="hover:underline">{institution.nama_institusi}</Link>
                    </h2>
                    <p className="mt-1 text-sm text-gray-700">{institution.lokasi_wilayah}</p>
                  </div>
                  <ComplianceBadge status={institution.status_kepatuhan} audited={!!audit} />
                </div>
                <p className="mt-4 text-sm text-gray-700">
                  {audit ? <>Skor {formatScore(Number(institution.skor_terakhir))}/100 · Audit {formatDate(audit.published_at)}</> : "Belum ada audit resmi."}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Link href={`/institutions/${institution.id_institution}`} className="rounded border border-blue-800 px-3 py-1.5 text-sm font-semibold text-blue-800 hover:bg-blue-50">Lihat detail</Link>
                  <SavedInstitutionButton institutionId={institution.id_institution} initialSaved />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}

export default function SavedPage() {
  return <Suspense fallback={<main className="mx-auto max-w-4xl px-4 py-8"><p role="status">Memuat institusi tersimpan...</p></main>}><SavedInstitutions /></Suspense>;
}
