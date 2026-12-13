import { RolePage } from "@/components/role-page";

export default function AuditorDashboard() {
  return <RolePage roles={["auditor"]} path="/dashboard/auditor" title="Dashboard Auditor" />;
}
