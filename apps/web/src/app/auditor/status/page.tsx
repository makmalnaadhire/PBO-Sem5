import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { AuditorStatusView } from "./auditor-status-view";

export const metadata: Metadata = {
  title: "Status Auditor",
};

export default function AuditorStatusPage() {
  return (
    <AppShell>
      <AuditorStatusView />
    </AppShell>
  );
}
