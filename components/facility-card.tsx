import Link from "next/link";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import type { Fasilitas } from "@/lib/types";
import { cn } from "@/lib/utils";

const formatTanggal = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function FacilityCard({
  fasilitas,
  terpilih = false,
  onTampilkanDiPeta,
  tingkatJudul: Judul = "h2",
}: {
  fasilitas: Fasilitas;
  /** Kartu disorot karena penandanya dipilih di peta. */
  terpilih?: boolean;
  /** Hanya diisi di beranda; memunculkan tombol "Tampilkan di peta". */
  onTampilkanDiPeta?: () => void;
  /** Tingkat judul nama fasilitas; "h3" bila kartu berada di bawah h2 lain. */
  tingkatJudul?: "h2" | "h3";
}) {
  const { id, nama, jenis, kecamatan, status, skor, ringkasan, tanggalAudit } =
    fasilitas;

  return (
    <article
      className={cn(
        "flex w-full flex-col gap-3 rounded-xl border bg-card p-5",
        terpilih ? "border-primary ring-1 ring-primary" : "border-border",
      )}
    >
      <div className="flex flex-col gap-1">
        {terpilih && (
          <p className="w-fit rounded-full border border-primary px-2 py-0.5 text-sm font-semibold text-primary">
            Dipilih di peta
          </p>
        )}
        <Judul className="text-xl font-bold">{nama}</Judul>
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

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Link
          href={`/fasilitas/${id}`}
          className="inline-flex min-h-11 w-fit items-center rounded-md font-semibold text-primary underline underline-offset-4 hover:text-primary-hover hover:decoration-2"
        >
          Lihat detail<span className="sr-only"> {nama}</span>
        </Link>
        {onTampilkanDiPeta && (
          <Button
            type="button"
            variant="outline"
            onClick={onTampilkanDiPeta}
            className="min-h-11 text-base"
          >
            Tampilkan di peta<span className="sr-only"> {nama}</span>
          </Button>
        )}
      </div>
    </article>
  );
}
