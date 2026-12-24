import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { BookmarkView } from "./bookmark-view";

export const metadata: Metadata = {
  title: "Bookmark Institusi",
};

export default function BookmarkPage() {
  return (
    <AppShell>
      <BookmarkView />
    </AppShell>
  );
}
