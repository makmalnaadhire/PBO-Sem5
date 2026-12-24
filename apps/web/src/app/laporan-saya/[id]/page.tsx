import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { ReportDetailView } from "./report-detail-view";

export const metadata: Metadata = {
  title: "Detail Laporan",
};

export const instant = false;

interface ReportDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ReportDetailPage({
  params,
}: ReportDetailPageProps) {
  const { id } = await params;
  return (
    <AppShell>
      <ReportDetailView key={id} reportId={id} />
    </AppShell>
  );
}
