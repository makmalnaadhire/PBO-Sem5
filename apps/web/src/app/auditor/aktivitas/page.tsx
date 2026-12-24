import type { Metadata } from "next";
import { AuditLogView } from "@/components/audit-log-view";

export const metadata: Metadata = {
  title: "Aktivitas Auditor",
};

export default function AuditorActivityPage() {
  return <AuditLogView scope="auditor" />;
}
