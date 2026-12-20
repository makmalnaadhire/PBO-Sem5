import Link from "next/link";
import { StatusBadge } from "@/components/status-badge";
import type { Fasilitas } from "@/lib/data/fasilitas-contoh";

const formatTanggal = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function FacilityCard({ fasilitas }: { fasilitas: Fasilitas }) {
  const { id, nama, jenis, kecamatan, status, skor, ringkasan, tanggalAudit } =
    fasilitas;

  return (
    <article className="flex w-full flex-col gap-3 rounded-xl border border-border bg-card p-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-bold">{nama}</h2>
        <p className="text-muted-foreground">
          {jenis} · {kecamatan}
        </p>
      </div>

      <StatusBadge status={status} skor={skor} />

      <p>{ringkasan}</p>

      <p className="text-sm text-muted-foreground">
        {tanggalAudit ? (
          <>
            Diaudit{" "}
            <time dateTime={tanggalAudit}>
              {formatTanggal.format(new Date(tanggalAudit))}
            </time>
          </>
        ) : (
          "Belum ada tanggal audit"
        )}
      </p>

      <Link
        href={`/fasilitas/${id}`}
        className="inline-flex min-h-11 w-fit items-center rounded-md font-semibold text-primary underline underline-offset-4 hover:text-primary-hover hover:decoration-2"
      >
        Lihat detail<span className="sr-only"> {nama}</span>
      </Link>
    </article>
  );
}
