import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { ReportFormView } from "./report-form-view";

export const metadata: Metadata = {
  title: "Lapor Kendala",
};

export const instant = false;

interface LaporPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function LaporPage({ searchParams }: LaporPageProps) {
  const query = await searchParams;
  const rawInstitutionId = query.institusi;
  const firstInstitutionId = Array.isArray(rawInstitutionId)
    ? rawInstitutionId[0]
    : rawInstitutionId;
  const initialInstitutionId = (firstInstitutionId ?? "").trim();

  return (
    <AppShell>
      <ReportFormView
        key={initialInstitutionId}
        initialInstitutionId={initialInstitutionId}
      />
    </AppShell>
  );
}
