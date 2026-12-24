import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { AccountView } from "./account-view";

export const metadata: Metadata = {
  title: "Area Pengguna",
};

export default function AkunPage() {
  return (
    <AppShell>
      <AccountView />
    </AppShell>
  );
}
