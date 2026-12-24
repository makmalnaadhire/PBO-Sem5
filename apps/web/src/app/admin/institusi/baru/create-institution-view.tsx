"use client";

import { AdminLayout } from "@/components/admin-layout";
import { SessionGate } from "@/components/session-gate";
import { InstitutionForm } from "../institution-form";

export function CreateInstitutionView() {
  return (
    <SessionGate allow="admin">
      {(session) => (
        <AdminLayout
          active="institusi"
          kicker="Master institusi Kota Balikpapan"
          title="Tambah institusi"
          description="Buat institusi atau fasilitas publik baru untuk Kota Balikpapan. Institusi aktif langsung tersedia di pilihan publik dan dapat dinonaktifkan kapan saja tanpa menghapus data historis."
          email={session.user.email}
        >
          <InstitutionForm mode="create" />
        </AdminLayout>
      )}
    </SessionGate>
  );
}
