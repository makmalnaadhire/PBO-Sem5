import type { Metadata } from "next";

export const metadata: Metadata = { title: "Form audit" };

export default function HalamanFormAudit() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-extrabold">Form audit</h1>
      <p className="mt-3 max-w-prose text-muted-foreground">Formulir audit aksesibilitas akan tampil di sini.</p>
    </div>
  );
}
