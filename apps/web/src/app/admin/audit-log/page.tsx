import type { Metadata } from "next";
import { AuditLogView } from "@/components/audit-log-view";

export const metadata: Metadata = {
  title: "Audit Log Admin",
};

export default function AdminAuditLogPage() {
  return <AuditLogView scope="admin" />;
}
