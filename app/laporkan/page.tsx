import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { daftarFasilitas } from "@/lib/queries";

export const metadata: Metadata = { title: "Laporkan" };

const JENIS_LAPORAN = [
  { value: "data-salah", label: "Data salah" },
  { value: "fasilitas-berubah", label: "Fasilitas berubah" },
  { value: "belum-terdaftar", label: "Fasilitas belum terdaftar" },
];

const KELAS_ISIAN =
  "min-h-11 w-full rounded-lg border border-input bg-card px-3 py-2 text-base text-foreground";

export default async function HalamanLaporkan() {
  const fasilitas = await daftarFasilitas();

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-3xl font-extrabold">Laporkan perubahan data</h1>
      <p className="mt-3 text-lg">
        Laporan membantu kami memperbaiki data: misalnya fasilitas yang sudah
        dibangun ulang, temuan yang tidak sesuai kenyataan, atau fasilitas
        yang belum ada di daftar. Laporan akan diperiksa sebelum data diubah.
      </p>

      <p
        id="pemberitahuan-laporan"
        className="mt-6 rounded-md border border-input bg-muted px-4 py-3 font-semibold text-foreground"
      >
        Pengiriman laporan belum aktif pada versi ini.
      </p>

      <form
        aria-describedby="pemberitahuan-laporan"
        className="mt-6 flex flex-col gap-6"
      >
        <div className="flex flex-col gap-2">
          <label htmlFor="laporan-fasilitas" className="font-semibold">
            Fasilitas
          </label>
          <select id="laporan-fasilitas" name="fasilitas" className={KELAS_ISIAN} defaultValue="">
            <option value="">Pilih fasilitas</option>
            {fasilitas.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nama}
              </option>
            ))}
            <option value="lainnya">Fasilitas tidak ada di daftar</option>
          </select>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-semibold">Jenis laporan</legend>
          {JENIS_LAPORAN.map(({ value, label }) => (
            <label
              key={value}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-input bg-card px-3"
            >
              <input type="radio" name="jenis" value={value} className="size-5 accent-primary" />
              {label}
            </label>
          ))}
        </fieldset>

        <div className="flex flex-col gap-2">
          <label htmlFor="laporan-uraian" className="font-semibold">
            Uraian
          </label>
          <textarea
            id="laporan-uraian"
            name="uraian"
            rows={5}
            className={KELAS_ISIAN}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="laporan-kontak" className="font-semibold">
            Email untuk dihubungi (opsional)
          </label>
          <input
            id="laporan-kontak"
            name="kontak"
            type="email"
            autoComplete="email"
            className={KELAS_ISIAN}
          />
        </div>

        <Button type="submit" disabled className="w-fit text-base">
          Kirim laporan
        </Button>
      </form>
    </div>
  );
}
