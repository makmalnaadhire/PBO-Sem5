import type { Metadata } from "next";
import { MasterAuditView } from "./master-audit-view";

export const metadata: Metadata = {
  title: "Kelola Master Audit",
};

export default function AdminMasterAuditPage() {
  return <MasterAuditView />;
}
