import type { Metadata } from "next";
import { CreateInstitutionView } from "./create-institution-view";

export const metadata: Metadata = {
  title: "Tambah Institusi",
};

export default function TambahInstitusiPage() {
  return <CreateInstitutionView />;
}
