import { RolePage } from "@/components/role-page";

export default function MyReportsPage() {
  return <RolePage roles={["public_user"]} path="/my-reports" title="Laporan Saya" />;
}
