import type { Metadata } from "next";
import { AuditAssignmentView } from "./audit-assignment-view";

export const metadata: Metadata = {
  title: "Penugasan Audit",
};

export default function AdminPenugasanPage() {
  return <AuditAssignmentView />;
}
