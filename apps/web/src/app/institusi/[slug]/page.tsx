import type { Metadata } from "next";
import { InstitutionDetailView } from "./institution-detail-view";

export const metadata: Metadata = {
  title: "Detail institusi",
};

export const instant = false;

export default async function InstitusiDetailPage({
  params,
}: PageProps<"/institusi/[slug]">) {
  const { slug } = await params;
  return <InstitutionDetailView key={slug} slug={slug} />;
}
