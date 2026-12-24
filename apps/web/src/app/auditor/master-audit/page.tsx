import type { Metadata } from "next";
import { AuditorMasterAuditView } from "./auditor-master-audit-view";

export const metadata: Metadata = {
  title: "Master Audit Auditor",
};

export default function AuditorMasterAuditPage() {
  return <AuditorMasterAuditView />;
}
