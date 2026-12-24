import type { Metadata } from "next";
import { AuditorTaskListView } from "./task-list-view";

export const metadata: Metadata = {
  title: "Tugas Audit",
};

export default function AuditorTugasPage() {
  return <AuditorTaskListView />;
}
