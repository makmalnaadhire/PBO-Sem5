import type { Metadata } from "next";
import { AuditorTaskDetailView } from "./task-detail-view";

export const metadata: Metadata = {
  title: "Detail Tugas Audit",
};

export const instant = false;

export default async function AuditorTugasDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AuditorTaskDetailView key={id} taskId={id} />;
}
