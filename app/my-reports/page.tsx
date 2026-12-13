import Link from "next/link";
import { Suspense } from "react";
import { EvidenceImage } from "@/components/evidence-image";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { LocalizedDate, LocalizedText, T } from "@/components/ui-preferences";
import { REPORT_STATUS_LABEL_EN } from "@/lib/labels";

const STATUS_STYLE: Record<string, string> = {
  menunggu: "border-gray-500 bg-gray-100 text-gray-900",
  ditinjau: "border-blue-800 bg-blue-50 text-blue-900",
  terjadwal: "border-indigo-800 bg-indigo-50 text-indigo-900",
  selesai: "border-green-800 bg-green-100 text-green-900",
  ditolak: "border-red-800 bg-red-100 text-red-900",
  arsip: "border-gray-600 bg-gray-200 text-gray-900",
};

const STATUS_LABEL: Record<string, string> = {
  menunggu: "Menunggu Tinjauan",
  ditinjau: "Ditinjau Auditor",
  terjadwal: "Masuk Jadwal Audit",
  selesai: "Selesai",
  ditolak: "Ditolak",
  arsip: "Diarsipkan",
};

async function ReportHistory() {
  const user = await requireRole(["public_user"], "/my-reports");
  const reports = await prisma.publicReport.findMany({
    where: { id_user: user.id },
    include: {
      institution: { select: { id_institution: true, nama_institusi: true } },
      zone: { select: { nama_zona: true } },
    },
    orderBy: { created_at: "desc" },
  });

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-extrabold"><T id="Laporan Saya" en="My Reports" /></h1>
      <p className="mt-1 text-sm text-gray-700"><T id="Pantau perkembangan laporan kendala yang pernah Anda kirim." en="Track the progress of barriers you have reported." /></p>
      {reports.length === 0 ? (
        <p className="mt-6 rounded-lg border border-dashed border-gray-400 p-8 text-center text-gray-700">
          <T id="Anda belum mengirim laporan kendala. Buka halaman detail gedung untuk membuat laporan." en="You have not submitted a report yet. Open a campus building detail page to create one." />
        </p>
      ) : (
        <ul className="mt-6 space-y-4">
          {reports.map((report) => (
            <li key={report.id_report} className="grid gap-4 rounded-lg border border-gray-300 bg-white p-4 shadow-sm sm:grid-cols-[12rem_1fr]">
              <div className="relative aspect-[3/2] overflow-hidden rounded bg-gray-100">
                <EvidenceImage
                  src={report.foto_bukti_url}
                  alt={`Foto bukti: ${report.judul_kendala}`}
                  width={320}
                  height={210}
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 className="text-lg font-bold">{report.judul_kendala}</h2>
                  <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${STATUS_STYLE[report.status_laporan]}`}>
                    <T id={STATUS_LABEL[report.status_laporan]} en={REPORT_STATUS_LABEL_EN[report.status_laporan]} />
                  </span>
                </div>
                <p className="mt-1 text-sm">
                  <Link href={`/institutions/${report.institution.id_institution}`} className="font-semibold text-blue-800 underline">
                    {report.institution.nama_institusi}
                  </Link>
                </p>
                <p className="mt-1 text-sm text-gray-700"><LocalizedText text={report.zone.nama_zona} /> · <LocalizedText text={report.detail_lokasi} /></p>
                <p className="mt-1 text-xs text-gray-600"><T id="Dilaporkan" en="Reported" /> <LocalizedDate date={report.created_at} /></p>
                <p className="mt-3 text-sm">{report.deskripsi}</p>
                {report.status_laporan === "ditolak" && report.alasan_tolak && (
                  <p className="mt-3 rounded border-l-4 border-red-700 bg-red-50 p-3 text-sm text-red-950">
                    <span className="font-bold"><T id="Alasan penolakan:" en="Reason for rejection:" /></span> {report.alasan_tolak}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

export default function MyReportsPage() {
  return <Suspense fallback={<main className="mx-auto max-w-4xl px-4 py-8"><p role="status"><T id="Memuat riwayat laporan..." en="Loading report history..." /></p></main>}><ReportHistory /></Suspense>;
}
