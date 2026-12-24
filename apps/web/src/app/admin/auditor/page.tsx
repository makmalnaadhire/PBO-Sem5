import type { Metadata } from "next";
import { AuditorVerificationView } from "./auditor-verification-view";

export const metadata: Metadata = {
  title: "Verifikasi Auditor",
};

export default function AdminAuditorPage() {
  return <AuditorVerificationView />;
}
