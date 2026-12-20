// Data dashboard publik. Hanya membaca, dan hanya dari audit "selesai":
// status dan skor tiap fasilitas diambil dari daftarFasilitas(), rincian
// butir dari detailFasilitas() (audit "selesai" terbaru). Draf audit tidak
// pernah ikut karena kedua fungsi itu hanya memuat audit berstatus "selesai".
import { cacheLife, cacheTag } from "next/cache";
import {
  TAG_FASILITAS,
  daftarFasilitas,
  detailFasilitas,
  type FasilitasTersimpan,
} from "@/lib/queries";
import { skorKategori } from "@/lib/skor";
import { URUTAN_STATUS } from "@/lib/status";
import {
  KATEGORI,
  type Butir,
  type KategoriId,
  type StatusAkses,
} from "@/lib/types";

export type RataKategori = {
  kategori: KategoriId;
  label: string;
  /** Rata-rata skor kategori, presisi penuh; null kalau tidak ada audit yang menilai kategori ini. */
  rataRata: number | null;
  /** Jumlah audit yang punya skor untuk kategori ini (kategori yang semua butirnya tidak berlaku tidak dihitung). */
  jumlahAudit: number;
};

export type KritisGagal = {
  kode: string;
  teks: string;
  /** Jumlah fasilitas yang butir ini dinilai "tidak". */
  gagal: number;
  /** Jumlah fasilitas yang butir ini dinilai (ya atau tidak). */
  dinilai: number;
};

export type DataDashboard = {
  fasilitas: FasilitasTersimpan[];
  jumlahPerStatus: Record<StatusAkses, number>;
  /** Jumlah audit "selesai" yang punya rincian butir (paling banyak satu per fasilitas). */
  jumlahAuditRinci: number;
  rataKategori: RataKategori[];
  kritisGagal: KritisGagal[];
};

const BATAS_KRITIS = 5;

/**
 * Memakai tag yang sama dengan beranda dan halaman detail (TAG_FASILITAS),
 * jadi updateTag(TAG_FASILITAS) di selesaikanAudit ikut menyegarkan dashboard.
 */
export async function dataDashboard(): Promise<DataDashboard> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAG_FASILITAS);

  const fasilitas = await daftarFasilitas();

  const jumlahPerStatus = Object.fromEntries(
    URUTAN_STATUS.map((s) => [s, fasilitas.filter((f) => f.status === s).length]),
  ) as Record<StatusAkses, number>;

  // Rincian butir: audit "selesai" terbaru tiap fasilitas yang statusnya dari audit.
  const daftarButir: Butir[][] = [];
  for (const f of fasilitas) {
    if (f.sumberStatus !== "audit") continue;
    const detail = await detailFasilitas(f.id);
    if (detail?.audit && detail.audit.butir.length > 0) {
      daftarButir.push(detail.audit.butir);
    }
  }

  const rataKategori = KATEGORI.map((k): RataKategori => {
    // Skor null (semua butir kategori tidak berlaku) tidak dihitung sebagai 0.
    const skor = daftarButir
      .map((butir) => skorKategori(butir, k.id))
      .filter((s): s is number => s !== null);
    return {
      kategori: k.id,
      label: k.label,
      rataRata:
        skor.length === 0 ? null : skor.reduce((a, b) => a + b, 0) / skor.length,
      jumlahAudit: skor.length,
    };
  });

  const perKode = new Map<string, KritisGagal>();
  for (const butir of daftarButir) {
    for (const b of butir) {
      if (!b.kritis || b.hasil === "tidak-berlaku") continue;
      const isi = perKode.get(b.id) ?? { kode: b.id, teks: b.teks, gagal: 0, dinilai: 0 };
      isi.dinilai++;
      if (b.hasil === "tidak") isi.gagal++;
      perKode.set(b.id, isi);
    }
  }
  const kritisGagal = [...perKode.values()]
    .filter((k) => k.gagal > 0)
    .sort((a, b) => b.gagal - a.gagal || bandingKode(a.kode, b.kode))
    .slice(0, BATAS_KRITIS);

  return {
    fasilitas,
    jumlahPerStatus,
    jumlahAuditRinci: daftarButir.length,
    rataKategori,
    kritisGagal,
  };
}

/** "2.10" diurutkan setelah "2.9". */
function bandingKode(a: string, b: string) {
  const [ka, ba] = a.split(".").map(Number);
  const [kb, bb] = b.split(".").map(Number);
  return ka - kb || ba - bb;
}

/** Skor terendah dulu; tanpa skor sesudahnya; belum diaudit paling bawah. */
export function urutkanUntukTabel(
  fasilitas: readonly FasilitasTersimpan[],
): FasilitasTersimpan[] {
  const peringkat = (f: FasilitasTersimpan) =>
    f.status === "belum" ? 2 : f.skor === null ? 1 : 0;
  return [...fasilitas].sort(
    (a, b) =>
      peringkat(a) - peringkat(b) ||
      (a.skor ?? 0) - (b.skor ?? 0) ||
      a.nama.localeCompare(b.nama, "id"),
  );
}
