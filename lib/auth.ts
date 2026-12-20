import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/lib/db";
import { adalahPeran, type Peran } from "@/lib/peran";

export { cocokSandi, hashSandi } from "@/lib/sandi";

export const NAMA_COOKIE_SESI = "sesi";
const UMUR_SESI_DETIK = 7 * 24 * 60 * 60;

export type PenggunaSesi = {
  id: string;
  nama: string;
  email: string;
  peran: Peran;
};

/** DB hanya menyimpan SHA-256 token; token asli hanya ada di cookie. */
function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Membuat sesi baru dan memasang cookie. Hanya di server action. */
export async function buatSesi(penggunaId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const sekarang = new Date();
  const kedaluwarsa = new Date(sekarang.getTime() + UMUR_SESI_DETIK * 1000);

  await db.$transaction([
    // Bersih-bersih sesi kedaluwarsa milik pengguna ini.
    db.sesi.deleteMany({ where: { penggunaId, kedaluwarsa: { lte: sekarang } } }),
    db.sesi.create({ data: { hashToken: hashToken(token), penggunaId, kedaluwarsa } }),
  ]);

  (await cookies()).set(NAMA_COOKIE_SESI, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: UMUR_SESI_DETIK,
  });
}

/** Menghapus sesi saat ini dari DB dan cookie. Hanya di server action. */
export async function hapusSesi(): Promise<void> {
  const toko = await cookies();
  const token = toko.get(NAMA_COOKIE_SESI)?.value;
  if (token) {
    await db.sesi.deleteMany({ where: { hashToken: hashToken(token) } });
  }
  toko.delete(NAMA_COOKIE_SESI);
}

/**
 * Pengguna yang sedang masuk, atau null. Sesi kedaluwarsa diabaikan.
 * Dibungkus React cache: satu permintaan hanya membaca DB sekali.
 */
export const penggunaSaatIni = cache(async (): Promise<PenggunaSesi | null> => {
  const token = (await cookies()).get(NAMA_COOKIE_SESI)?.value;
  if (!token || token.length > 100) return null;

  const sesi = await db.sesi.findUnique({
    where: { hashToken: hashToken(token) },
    select: {
      kedaluwarsa: true,
      pengguna: { select: { id: true, nama: true, email: true, peran: true } },
    },
  });
  if (!sesi) return null;
  // Waktu sekarang harus dibaca per permintaan, bukan saat prerender.
  await io();
  if (sesi.kedaluwarsa.getTime() <= Date.now()) return null;

  const { pengguna } = sesi;
  if (!adalahPeran(pengguna.peran)) return null;
  return { ...pengguna, peran: pengguna.peran };
});

/**
 * Tujuan ?ke= yang aman: hanya path relatif di situs ini ("/..." tetapi
 * bukan "//", tanpa "\" dan karakter kontrol). Kosong → null (pakai tujuan bawaan peran);
 * tidak sah → "/".
 */
export function tujuanAman(ke: unknown): string | null {
  if (typeof ke !== "string" || ke === "") return null;
  if (
    ke.length > 500 ||
    !ke.startsWith("/") ||
    ke.startsWith("//") ||
    ke.includes("\\") ||
    [...ke].some((c) => c.charCodeAt(0) < 0x20)
  ) {
    return "/";
  }
  const dasar = "http://edutrax.invalid";
  const url = new URL(ke, dasar);
  if (url.origin !== dasar) return "/";
  return `${url.pathname}${url.search}${url.hash}`;
}

/** URL halaman masuk yang kembali ke `ke` setelah login. */
export function urlMasuk(ke: string): string {
  const tujuan = tujuanAman(ke) ?? "/";
  return `/masuk?ke=${encodeURIComponent(tujuan).replaceAll("%2F", "/")}`;
}

/**
 * Untuk halaman: belum masuk → redirect ke /masuk?ke=<ke>;
 * peran tidak termasuk `peran` → 404 (halaman tidak dibuka sama sekali).
 */
export async function wajibPeran(ke: string, ...peran: Peran[]): Promise<PenggunaSesi> {
  const pengguna = await penggunaSaatIni();
  if (!pengguna) redirect(urlMasuk(ke));
  if (!peran.includes(pengguna.peran)) notFound();
  return pengguna;
}

/**
 * Untuk server action: pengguna bila perannya termasuk `peran`, selain itu
 * null. Pemanggil wajib menolak tanpa menulis DB bila hasilnya null.
 */
export async function penggunaDenganPeran(
  ...peran: Peran[]
): Promise<PenggunaSesi | null> {
  const pengguna = await penggunaSaatIni();
  return pengguna && peran.includes(pengguna.peran) ? pengguna : null;
}
