import type { Metadata } from "next";
import { Suspense } from "react";
import { InstitutionListView } from "./institution-list-view";

export const metadata: Metadata = {
  title: "Kelola Institusi",
};

export default function AdminInstitusiPage() {
  return (
    <Suspense
      fallback={
        <p role="status" className="text-muted">
          Memuat halaman institusi...
        </p>
      }
    >
      <InstitutionListView />
    </Suspense>
  );
}
