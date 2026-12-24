import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { OfficialReportView } from "./official-report-view";

export const metadata: Metadata = {
  title: "Laporan resmi",
};

export const instant = false;

export default async function LaporanResmiPage({
  params,
}: PageProps<"/laporan/[id]">) {
  const { id } = await params;
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="konten" className="flex-1">
        <div className="mx-auto w-full max-w-[1120px] px-5 py-10 sm:px-6 sm:py-12">
          <OfficialReportView key={id} reportId={id} />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
