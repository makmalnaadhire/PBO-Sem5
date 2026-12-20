// Akses baca laporan warga. Tidak ada tulis di sini (tulis ada di
// app/laporkan/aksi.ts dan app/laporan-masuk/aksi.ts). Laporan tidak pernah
// dipakai oleh lib/skor.ts, lib/status.ts, atau lib/dashboard.ts.
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { TAG_FASILITAS } from "@/lib/queries";

export type LaporanPublik = {
  id: string;
  /** ISO 8601 (UTC). */
  tanggal: string;
  jenis: string;
  kategori: string | null;
  uraian: string;
};

/**
 * Laporan "diterima" untuk satu fasilitas, terbaru dulu, paling banyak 5.
 * Sengaja tanpa nama pelapor. Memakai TAG_FASILITAS supaya terima/tolak
 * (updateTag) langsung menyegarkan halaman detail.
 */
export async function laporanDiterimaFasilitas(
  fasilitasId: string,
): Promise<LaporanPublik[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAG_FASILITAS);

  const baris = await db.laporan.findMany({
    where: { fasilitasId, status: "diterima" },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 5,
    select: { id: true, createdAt: true, jenis: true, kategori: true, uraian: true },
  });
  return baris.map((b) => ({
    id: b.id,
    tanggal: b.createdAt.toISOString(),
    jenis: b.jenis,
    kategori: b.kategori,
    uraian: b.uraian,
  }));
}

export type LaporanMasuk = {
  id: string;
  /** null = "fasilitas tidak ada di daftar". */
  fasilitas: { id: string; nama: string } | null;
  jenis: string;
  kategori: string | null;
  uraian: string;
  status: string;
  tanggal: string;
  /** Nama akun pelapor; null bila akunnya sudah terhapus. */
  pelapor: string | null;
};

const pilihLaporanMasuk = {
  id: true,
  jenis: true,
  kategori: true,
  uraian: true,
  status: true,
  createdAt: true,
  fasilitas: { select: { id: true, nama: true } },
  pengguna: { select: { nama: true } },
} as const;

function keLaporanMasuk(
  b: Awaited<ReturnType<typeof db.laporan.findMany<{ select: typeof pilihLaporanMasuk }>>>[number],
): LaporanMasuk {
  return {
    id: b.id,
    fasilitas: b.fasilitas,
    jenis: b.jenis,
    kategori: b.kategori,
    uraian: b.uraian,
    status: b.status,
    tanggal: b.createdAt.toISOString(),
    pelapor: b.pengguna?.nama ?? null,
  };
}

/** Semua laporan "menunggu", terlama dulu. Tanpa cache: dibaca segar. */
export async function laporanMenunggu(): Promise<LaporanMasuk[]> {
  const baris = await db.laporan.findMany({
    where: { status: "menunggu" },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: pilihLaporanMasuk,
  });
  return baris.map(keLaporanMasuk);
}

/** 20 laporan yang sudah ditinjau, terbaru ditinjau dulu. Tanpa cache. */
export async function laporanSudahDitinjau(): Promise<LaporanMasuk[]> {
  const baris = await db.laporan.findMany({
    where: { status: { in: ["diterima", "ditolak"] } },
    orderBy: [{ ditinjauPada: "desc" }, { id: "desc" }],
    take: 20,
    select: pilihLaporanMasuk,
  });
  return baris.map(keLaporanMasuk);
}
