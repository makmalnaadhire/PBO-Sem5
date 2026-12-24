import type { Metadata } from "next";
import { EditInstitutionView } from "./edit-institution-view";

export const metadata: Metadata = {
  title: "Ubah Institusi",
};

export const instant = false;

export default async function UbahInstitusiPage({
  params,
}: PageProps<"/admin/institusi/[id]">) {
  const { id } = await params;
  return <EditInstitutionView institutionId={id} />;
}
