"use client";

import { useActionState } from "react";
import { mulaiAudit } from "@/app/audit/[id]/aksi";
import { Button } from "@/components/ui/button";

export function MulaiAudit({ fasilitasId }: { fasilitasId: string }) {
  const [hasil, kirim, sedangMemulai] = useActionState(
    async (): Promise<{ pesan: string } | null> => mulaiAudit(fasilitasId),
    null,
  );

  return (
    <form action={kirim} className="mt-6">
      <div aria-live="assertive">
        {hasil && (
          <p className="mb-4 rounded-md border border-status-tidak bg-status-tidak-bg px-4 py-3 font-semibold text-status-tidak">
            {hasil.pesan}
          </p>
        )}
      </div>
      <Button
        type="submit"
        disabled={sedangMemulai}
        className="min-h-11 text-base"
      >
        {sedangMemulai ? "Membuat draf audit…" : "Mulai audit"}
      </Button>
    </form>
  );
}
