import type { Metadata } from "next";
import { ModerationView } from "./moderation-view";

export const metadata: Metadata = {
  title: "Moderasi Laporan",
};

export default function AdminModerasiPage() {
  return <ModerationView />;
}
