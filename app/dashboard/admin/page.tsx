import { RolePage } from "@/components/role-page";

export default function AdminDashboard() {
  return <RolePage roles={["super_admin"]} path="/dashboard/admin" title="Dashboard Super Admin" />;
}
