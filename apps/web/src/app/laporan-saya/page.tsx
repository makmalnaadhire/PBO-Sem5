import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { ReportListView } from "./report-list-view";

export const metadata: Metadata = {
  title: "Laporan Saya",
};

export default function LaporanSayaPage() {
  return (
    <AppShell>
      <ReportListView />
    </AppShell>
  );
}
