import type { Metadata } from "next";
import { AuditorView } from "./auditor-view";

export const metadata: Metadata = {
  title: "Area Auditor",
};

export default function AuditorPage() {
  return <AuditorView />;
}
