"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { CheckIcon, XIcon } from "lucide-react";
import { selesaikanAudit, simpanDraf } from "@/app/audit/[id]/aksi";
import { StatusIcon } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  BATAS_CATATAN,
  memenuhiSyarat,
  type ButirForm,
  type HasilAksi,
  type IsianButir,
} from "@/lib/form-audit";
import {
  adaKritisGagal,
  skorKategori,
  skorTotal,
  statusDariSkor,
  statusKategori,
} from "@/lib/skor";
import { INFO_STATUS } from "@/lib/status";
import { KATEGORI, type Butir, type HasilButir } from "@/lib/types";
import { cn } from "@/lib/utils";

const PILIHAN: { nilai: HasilButir; label: string }[] = [
  { nilai: "ya", label: "Ya" },
  { nilai: "tidak", label: "Tidak" },
  { nilai: "tidak-berlaku", label: "Tidak berlaku" },
];

/** Langkah 0–5 = kategori, 6 = layar tinjau. */
const LANGKAH_TINJAU = KATEGORI.length;

const formatJam = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
  // Balikpapan (WITA). Zona tetap supaya server dan peramban sama.
  timeZone: "Asia/Makassar",
});

type IsianLokal = {
  hasil: HasilButir | null;
  /** Teks mentah dari input angka; "" berarti kosong. */
  nilaiTeks: string;
  catatan: string;
};

type Galat = NonNullable<Extract<HasilAksi, { ok: false }>["galat"]>;

function keNilai(teks: string): number | null {
  const bersih = teks.trim().replace(",", ".");
  return bersih === "" ? null : Number(bersih);
}

export function FormAudit({
  auditId,
  namaFasilitas,
  butir,
  diperbaruiPada,
}: {
  auditId: string;
  namaFasilitas: string;
  butir: ButirForm[];
  diperbaruiPada: string;
}) {
  const [isian, setIsian] = useState<Record<string, IsianLokal>>(() =>
    Object.fromEntries(
      butir.map((b) => [
        b.templateId,
        {
          hasil: b.hasil,
          nilaiTeks: b.nilai === null ? "" : String(b.nilai),
          catatan: b.catatan ?? "",
        },
      ]),
    ),
  );
  const [langkah, setLangkah] = useState(0);
  const [tersimpanPada, setTersimpanPada] = useState(diperbaruiPada);
  const [adaPerubahan, setAdaPerubahan] = useState(false);
  const [pesanGalat, setPesanGalat] = useState("");
  const [galat, setGalat] = useState<Galat>({});
  const [menyimpan, startTransition] = useTransition();

  const versiRef = useRef(0);
  const judulRef = useRef<HTMLHeadingElement>(null);
  /**
   * Target fokus setelah render berikutnya: id elemen, atau null untuk judul
   * langkah. Dipicu lewat `mintaFokus`, supaya juga jalan bila langkah sama.
   */
  const fokusRef = useRef<string | null | undefined>(undefined);
  const [permintaanFokus, setPermintaanFokus] = useState(0);
  function mintaFokus(id: string | null) {
    fokusRef.current = id;
    setPermintaanFokus((n) => n + 1);
  }

  useEffect(() => {
    if (fokusRef.current === undefined) return;
    const target = fokusRef.current
      ? document.getElementById(fokusRef.current)
      : judulRef.current;
    fokusRef.current = undefined;
    target?.focus();
    target?.scrollIntoView({ block: "center" });
  }, [langkah, permintaanFokus]);

  // Peringatkan bila tab ditutup sementara ada isian yang belum tersimpan.
  useEffect(() => {
    if (!adaPerubahan) return;
    const cegah = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", cegah);
    return () => window.removeEventListener("beforeunload", cegah);
  }, [adaPerubahan]);

  const total = butir.length;
  const terisi = butir.filter((b) => isian[b.templateId].hasil !== null).length;
  const kosong = butir.filter((b) => isian[b.templateId].hasil === null);

  function ubah(templateId: string, perubahan: Partial<IsianLokal>) {
    versiRef.current++;
    setAdaPerubahan(true);
    setIsian((lama) => ({
      ...lama,
      [templateId]: { ...lama[templateId], ...perubahan },
    }));
  }

  function ubahNilai(b: ButirForm, teks: string) {
    const syarat = memenuhiSyarat(b, keNilai(teks));
    const hasilSaatIni = isian[b.templateId].hasil;
    // Hasil ukur yang sah menentukan Ya/Tidak, kecuali auditor memilih
    // "Tidak berlaku".
    const hasil =
      syarat === null || hasilSaatIni === "tidak-berlaku"
        ? hasilSaatIni
        : syarat
          ? "ya"
          : "tidak";
    ubah(b.templateId, { nilaiTeks: teks, hasil });
  }

  async function simpan(): Promise<boolean> {
    const versi = versiRef.current;
    const data: IsianButir[] = butir.map((b) => {
      const i = isian[b.templateId];
      return {
        templateId: b.templateId,
        hasil: i.hasil,
        nilai: keNilai(i.nilaiTeks),
        catatan: i.catatan === "" ? null : i.catatan,
      };
    });
    const hasil = await simpanDraf(auditId, data);
    if (hasil.ok) {
      setTersimpanPada(hasil.disimpanPada);
      setPesanGalat("");
      setGalat({});
      if (versiRef.current === versi) setAdaPerubahan(false);
      return true;
    }
    setPesanGalat(hasil.pesan);
    setGalat(hasil.galat ?? {});
    // Buka kategori pertama yang berisi galat dan fokus ke kolom yang salah.
    const butirGalat = butir.find((b) => hasil.galat?.[b.templateId]);
    if (butirGalat) {
      const g = hasil.galat![butirGalat.templateId];
      const dasar = `butir-${butirGalat.templateId}`;
      mintaFokus(
        g.nilai
          ? `${dasar}-nilai`
          : g.catatan
            ? `${dasar}-catatan`
            : `hasil-${butirGalat.templateId}-ya`,
      );
      setLangkah(KATEGORI.findIndex((k) => k.id === butirGalat.kategori));
    }
    return false;
  }

  function pindah(ke: number, fokusButir: string | null = null) {
    if (menyimpan) return;
    startTransition(async () => {
      if (await simpan()) {
        mintaFokus(fokusButir && `hasil-${fokusButir}-ya`);
        setLangkah(ke);
      }
    });
  }

  function simpanSaja() {
    if (menyimpan) return;
    startTransition(async () => {
      await simpan();
    });
  }

  function selesaikan() {
    if (menyimpan || kosong.length > 0) return;
    startTransition(async () => {
      if (!(await simpan())) return;
      // Bila berhasil, server mengalihkan ke halaman detail fasilitas.
      const hasil = await selesaikanAudit(auditId);
      if (hasil && !hasil.ok) setPesanGalat(hasil.pesan);
    });
  }

  const kategori = KATEGORI[langkah];
  const persen = total === 0 ? 0 : Math.round((terisi / total) * 100);

  return (
    <div>
      <p className="inline-flex rounded-md border border-input bg-muted px-3 py-2 font-semibold text-foreground">
        Mode demo — belum ada login auditor
      </p>

      <header className="mt-4">
        <p className="text-sm font-semibold tracking-wider text-muted-foreground uppercase">
          Form audit
        </p>
        <h1 className="mt-1 text-3xl font-extrabold">{namaFasilitas}</h1>
        <p className="mt-2 font-semibold">
          {langkah < LANGKAH_TINJAU
            ? `Kategori ${langkah + 1} dari ${KATEGORI.length}`
            : "Tinjauan akhir"}
        </p>

        <div
          role="progressbar"
          aria-label="Butir terisi"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={terisi}
          aria-valuetext={`${terisi} dari ${total} butir terisi`}
          className="mt-3 h-2.5 overflow-hidden rounded-full border border-input bg-muted"
        >
          <div className="h-full bg-primary" style={{ width: `${persen}%` }} />
        </div>
        <div className="mt-2 flex flex-wrap justify-between gap-x-4 gap-y-1">
          <p aria-hidden="true">
            {terisi} / {total} butir terisi
          </p>
          <p role="status" className="text-muted-foreground">
            {menyimpan
              ? "Menyimpan draf…"
              : adaPerubahan
                ? "Ada perubahan yang belum disimpan"
                : `Draf tersimpan ${formatJam.format(new Date(tersimpanPada))}`}
          </p>
        </div>
      </header>

      <div aria-live="assertive" className="mt-4">
        {pesanGalat && (
          <p className="rounded-md border border-status-tidak bg-status-tidak-bg px-4 py-3 font-semibold text-status-tidak">
            {pesanGalat}
          </p>
        )}
      </div>

      <form
        // Validasi dilakukan server (pesan berbahasa Indonesia), bukan
        // pesan bawaan peramban yang mengikuti bahasa peramban.
        noValidate
        className="mt-6"
        onSubmit={(e) => {
          e.preventDefault();
          simpanSaja();
        }}
      >
        {kategori ? (
          <section aria-labelledby="judul-langkah">
            <h2
              id="judul-langkah"
              ref={judulRef}
              tabIndex={-1}
              className="text-2xl font-bold"
            >
              {kategori.label}
            </h2>
            <div className="mt-4 flex flex-col gap-4">
              {butir
                .filter((b) => b.kategori === kategori.id)
                .map((b) => (
                  <IsianSatuButir
                    key={b.templateId}
                    butir={b}
                    isian={isian[b.templateId]}
                    galat={galat[b.templateId]}
                    onPilih={(hasil) => ubah(b.templateId, { hasil })}
                    onNilai={(teks) => ubahNilai(b, teks)}
                    onCatatan={(catatan) => ubah(b.templateId, { catatan })}
                  />
                ))}
            </div>
          </section>
        ) : (
          <Tinjauan
            judulRef={judulRef}
            butir={butir}
            isian={isian}
            kosong={kosong}
            menyimpan={menyimpan}
            onKeButir={(b) =>
              pindah(
                KATEGORI.findIndex((k) => k.id === b.kategori),
                b.templateId,
              )
            }
            onSelesaikan={selesaikan}
          />
        )}

        <div className="mt-8 flex flex-wrap gap-3 border-t border-border pt-6">
          {langkah > 0 && (
            <Button
              type="button"
              variant="outline"
              className="text-base"
              onClick={() => pindah(langkah - 1)}
            >
              Sebelumnya
            </Button>
          )}
          <Button type="submit" variant="outline" className="text-base">
            Simpan draf
          </Button>
          {langkah < LANGKAH_TINJAU && (
            <Button
              type="button"
              className="text-base"
              onClick={() => pindah(langkah + 1)}
            >
              {langkah + 1 < LANGKAH_TINJAU
                ? `Lanjut: ${KATEGORI[langkah + 1].label}`
                : "Tinjau & selesaikan"}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}

function IsianSatuButir({
  butir: b,
  isian,
  galat,
  onPilih,
  onNilai,
  onCatatan,
}: {
  butir: ButirForm;
  isian: IsianLokal;
  galat: Galat[string] | undefined;
  onPilih: (hasil: HasilButir) => void;
  onNilai: (teks: string) => void;
  onCatatan: (catatan: string) => void;
}) {
  const dasar = `butir-${b.templateId}`;
  const idGalatHasil = `${dasar}-galat-hasil`;
  const idNilai = `${dasar}-nilai`;
  const idSyarat = `${dasar}-syarat`;
  const idEvaluasi = `${dasar}-evaluasi`;
  const idGalatNilai = `${dasar}-galat-nilai`;
  const idCatatan = `${dasar}-catatan`;
  const idHitung = `${dasar}-hitung`;
  const idGalatCatatan = `${dasar}-galat-catatan`;

  const syarat = memenuhiSyarat(b, keNilai(isian.nilaiTeks));
  const rasio = b.satuan === "rasio";

  return (
    <fieldset className="rounded-xl border border-border bg-card p-4">
      <legend id={`${dasar}-legend`} className="float-left w-full font-semibold">
        <span className="mr-2 text-muted-foreground">{b.kode}</span>
        {b.teks}
        {b.kritis && (
          <span className="ml-2 inline-flex rounded-full border border-input px-2 py-0.5 align-middle text-sm font-semibold">
            Butir kritis
          </span>
        )}
      </legend>

      <div
        role="radiogroup"
        aria-labelledby={`${dasar}-legend`}
        aria-invalid={galat?.hasil ? true : undefined}
        aria-describedby={galat?.hasil ? idGalatHasil : undefined}
        className="clear-both grid grid-cols-3 gap-2 pt-3"
      >
        {PILIHAN.map((p) => {
          const dipilih = isian.hasil === p.nilai;
          return (
            <label
              key={p.nilai}
              className={cn(
                "flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-center font-semibold",
                "has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
                dipilih
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-input bg-background hover:bg-muted",
              )}
            >
              <input
                type="radio"
                id={`hasil-${b.templateId}-${p.nilai}`}
                name={`hasil-${b.templateId}`}
                value={p.nilai}
                checked={dipilih}
                onChange={() => onPilih(p.nilai)}
                aria-describedby={galat?.hasil ? idGalatHasil : undefined}
                className="sr-only"
              />
              {dipilih && <CheckIcon aria-hidden="true" className="size-4 shrink-0" />}
              {p.label}
            </label>
          );
        })}
      </div>
      {galat?.hasil && (
        <p id={idGalatHasil} className="mt-2 text-sm font-semibold text-status-tidak">
          {galat.hasil}
        </p>
      )}

      {b.satuan && (
        <div className="mt-4">
          <label htmlFor={idNilai} className="font-semibold">
            {rasio ? "Hasil ukur kemiringan (1 : n)" : `Hasil ukur (${b.satuan})`}
          </label>
          {b.syaratTeks && (
            <p id={idSyarat} className="text-sm text-muted-foreground">
              Syarat: {b.syaratTeks}
            </p>
          )}
          <div className="mt-2 flex items-center gap-2">
            {rasio && (
              <span aria-hidden="true" className="text-lg font-semibold">
                1 :
              </span>
            )}
            <Input
              id={idNilai}
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              value={isian.nilaiTeks}
              onChange={(e) => onNilai(e.target.value)}
              aria-invalid={galat?.nilai ? true : undefined}
              aria-describedby={
                [
                  b.syaratTeks && idSyarat,
                  syarat !== null && idEvaluasi,
                  galat?.nilai && idGalatNilai,
                ]
                  .filter(Boolean)
                  .join(" ") || undefined
              }
              className="w-32"
            />
            {!rasio && (
              <span aria-hidden="true" className="font-semibold">
                {b.satuan}
              </span>
            )}
          </div>
          <p id={idEvaluasi} aria-live="polite" className="mt-2 font-semibold">
            {syarat === true && (
              <span className="inline-flex items-center gap-1.5 text-status-aksesibel">
                <CheckIcon aria-hidden="true" className="size-4" />
                Memenuhi syarat
              </span>
            )}
            {syarat === false && (
              <span className="inline-flex items-center gap-1.5 text-status-tidak">
                <XIcon aria-hidden="true" className="size-4" />
                Tidak memenuhi syarat
              </span>
            )}
          </p>
          {galat?.nilai && (
            <p id={idGalatNilai} className="mt-1 text-sm font-semibold text-status-tidak">
              {galat.nilai}
            </p>
          )}
        </div>
      )}

      <div className="mt-4">
        <label htmlFor={idCatatan} className="font-semibold">
          Catatan (opsional)
        </label>
        <Textarea
          id={idCatatan}
          value={isian.catatan}
          maxLength={BATAS_CATATAN}
          onChange={(e) => onCatatan(e.target.value)}
          aria-invalid={galat?.catatan ? true : undefined}
          aria-describedby={
            galat?.catatan ? `${idHitung} ${idGalatCatatan}` : idHitung
          }
          className="mt-2 md:text-base"
        />
        <p id={idHitung} className="mt-1 text-sm text-muted-foreground">
          {isian.catatan.length} / {BATAS_CATATAN} karakter
        </p>
        {galat?.catatan && (
          <p id={idGalatCatatan} className="mt-1 text-sm font-semibold text-status-tidak">
            {galat.catatan}
          </p>
        )}
      </div>
    </fieldset>
  );
}

function Tinjauan({
  judulRef,
  butir,
  isian,
  kosong,
  menyimpan,
  onKeButir,
  onSelesaikan,
}: {
  judulRef: React.RefObject<HTMLHeadingElement | null>;
  butir: ButirForm[];
  isian: Record<string, IsianLokal>;
  kosong: ButirForm[];
  menyimpan: boolean;
  onKeButir: (b: ButirForm) => void;
  onSelesaikan: () => void;
}) {
  // Butir terisi dalam bentuk yang dipakai lib/skor.ts.
  const terisi: Butir[] = butir.flatMap((b) => {
    const hasil = isian[b.templateId].hasil;
    return hasil === null
      ? []
      : [{ id: b.kode, kategori: b.kategori, teks: b.teks, hasil, kritis: b.kritis }];
  });
  const skor = skorTotal(terisi);
  const status = skor === null ? null : statusDariSkor(skor, adaKritisGagal(terisi));

  return (
    <section aria-labelledby="judul-langkah">
      <h2 id="judul-langkah" ref={judulRef} tabIndex={-1} className="text-2xl font-bold">
        Tinjau &amp; selesaikan
      </h2>

      <p className="mt-3 flex flex-wrap items-center gap-2">
        <span className="font-semibold">Skor dari isian saat ini:</span>
        {skor === null || status === null ? (
          "belum ada butir yang dinilai"
        ) : (
          <>
            <span className="text-xl font-extrabold">{skor} / 100</span>
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <StatusIcon status={status} />
              {INFO_STATUS[status].label}
            </span>
          </>
        )}
      </p>

      <div className="mt-4 rounded-xl border border-border bg-card p-2">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Kategori</TableHead>
              <TableHead scope="col">Skor</TableHead>
              <TableHead scope="col">Terisi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {KATEGORI.map((k) => {
              const semua = butir.filter((b) => b.kategori === k.id);
              const isi = terisi.filter((b) => b.kategori === k.id);
              const skorK = skorKategori(terisi, k.id);
              return (
                <TableRow key={k.id}>
                  <TableHead scope="row" className="font-semibold whitespace-normal">
                    {k.label}
                  </TableHead>
                  <TableCell className="whitespace-normal">
                    {skorK !== null ? (
                      <span className="inline-flex items-center gap-1.5">
                        <StatusIcon status={statusKategori(skorK)} />
                        {skorK} / 100 ({INFO_STATUS[statusKategori(skorK)].label})
                      </span>
                    ) : isi.length > 0 ? (
                      "Tidak berlaku"
                    ) : (
                      "Belum diisi"
                    )}
                  </TableCell>
                  <TableCell>
                    {isi.length} dari {semua.length}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {kosong.length > 0 && (
        <div className="mt-6">
          <h3 className="text-lg font-bold">
            Butir yang belum diisi ({kosong.length})
          </h3>
          <ul className="mt-2 flex flex-col">
            {kosong.map((b) => (
              <li key={b.templateId}>
                <button
                  type="button"
                  onClick={() => onKeButir(b)}
                  className="inline-flex min-h-11 cursor-pointer items-center rounded-md text-left font-semibold text-primary underline underline-offset-4 hover:text-primary-hover hover:decoration-2"
                >
                  {KATEGORI.find((k) => k.id === b.kategori)?.label}: {b.kode}{" "}
                  {b.teks}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-6 flex flex-col items-start gap-2">
        <Button
          type="button"
          className="text-base"
          disabled={kosong.length > 0 || menyimpan}
          aria-describedby={kosong.length > 0 ? "alasan-selesai" : undefined}
          onClick={onSelesaikan}
        >
          Selesaikan audit
        </Button>
        {kosong.length > 0 && (
          <p id="alasan-selesai" className="font-semibold">
            Belum dapat diselesaikan: masih ada {kosong.length} butir yang belum
            diisi.
          </p>
        )}
      </div>
    </section>
  );
}
