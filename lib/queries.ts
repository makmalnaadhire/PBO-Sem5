import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import {
  adaKritisGagal,
  skorTotal,
  statusDariSkor,
} from "@/lib/skor";
import {
  JENIS_FASILITAS,
  KATEGORI,
  type AuditFasilitas,
  type Butir,
  type Fasilitas,
  type HasilButir,
  type JenisFasilitas,
  type KategoriId,
  type StatusAkses,
} from "@/lib/types";

/**
 * Semua query dibungkus "use cache" dengan tag ini. Data hanya berubah lewat
 * seed untuk saat ini; fitur yang menulis data nanti cukup memanggil
 * revalidateTag/updateTag(TAG_FASILITAS).
 */
export const TAG_FASILITAS = "fasilitas";

// Validasi kolom String yang berisi pilihan tetap (SQLite tidak menegakkan enum).

const STATUS_AKSES: readonly StatusAkses[] = ["aksesibel", "sebagian", "tidak", "belum"];
const HASIL_BUTIR: readonly HasilButir[] = ["ya", "tidak", "tidak-berlaku"];
const KATEGORI_ID: readonly KategoriId[] = KATEGORI.map((k) => k.id);

function pastikan<T extends string>(
  nilai: string,
  pilihan: readonly T[],
  nama: string,
): T {
  if ((pilihan as readonly string[]).includes(nilai)) return nilai as T;
  throw new Error(`Nilai ${nama} tidak dikenal: "${nilai}"`);
}

function tanggalIso(tanggal: Date | null): string | null {
  return tanggal ? tanggal.toISOString().slice(0, 10) : null;
}

const sertakanAuditSelesaiTerbaru = {
  audit: {
    where: { status: "selesai" },
    orderBy: { tanggal: "desc" },
    take: 1,
    include: { hasil: { include: { template: true } } },
  },
} as const;

type BarisFasilitas = Awaited<
  ReturnType<
    typeof db.fasilitas.findMany<{ include: typeof sertakanAuditSelesaiTerbaru }>
  >
>[number];
type BarisAudit = BarisFasilitas["audit"][number];

/** Butir dari audit; butir yang belum diisi (hasil null) tidak ikut. */
function keButir(audit: BarisAudit): Butir[] {
  const urutanKategori = (k: string) => KATEGORI_ID.indexOf(k as KategoriId);

  return audit.hasil
    .filter((h) => h.hasil !== null)
    .sort(
      (a, b) =>
        urutanKategori(a.template.kategori) - urutanKategori(b.template.kategori) ||
        a.template.urutan - b.template.urutan,
    )
    .map((h): Butir => {
      const t = h.template;
      const butir: Butir = {
        id: t.kode,
        kategori: pastikan(t.kategori, KATEGORI_ID, "kategori"),
        teks: t.teks,
        hasil: pastikan(h.hasil as string, HASIL_BUTIR, "hasil"),
      };
      if (t.kritis) butir.kritis = true;
      if (t.satuan && t.syaratTeks && h.nilai !== null) {
        butir.ukuran = { nilai: h.nilai, satuan: t.satuan, syarat: t.syaratTeks };
      }
      if (h.catatan) butir.catatan = h.catatan;
      return butir;
    });
}

/**
 * Asal status: "audit" = dari Audit "selesai" terbaru, "contoh" = dari
 * statusContoh, "belum" = keduanya kosong.
 */
export type SumberStatus = "audit" | "contoh" | "belum";

/** Fasilitas hasil query, ditambah asal statusnya. */
export type FasilitasTersimpan = Fasilitas & { sumberStatus: SumberStatus };

/**
 * Status dan skor: dihitung dari Audit "selesai" terbaru kalau ada;
 * kalau tidak, pakai statusContoh/skorContoh; kalau keduanya kosong, "belum".
 */
function keFasilitas(baris: BarisFasilitas): {
  fasilitas: FasilitasTersimpan;
  audit: AuditFasilitas | undefined;
} {
  const auditTerbaru = baris.audit[0];

  let sumberStatus: SumberStatus;
  let status: StatusAkses;
  let skor: number | null;
  let tanggalAudit: string | null;
  let audit: AuditFasilitas | undefined;

  if (auditTerbaru) {
    const butir = keButir(auditTerbaru);
    skor = skorTotal(butir);
    status = skor === null ? "belum" : statusDariSkor(skor, adaKritisGagal(butir));
    tanggalAudit = tanggalIso(auditTerbaru.tanggal);
    audit = { fasilitasId: baris.id, auditor: auditTerbaru.auditor, butir };
    sumberStatus = "audit";
  } else {
    sumberStatus =
      baris.statusContoh && baris.statusContoh !== "belum" ? "contoh" : "belum";
    status = baris.statusContoh
      ? pastikan(baris.statusContoh, STATUS_AKSES, "statusContoh")
      : "belum";
    skor = baris.skorContoh;
    tanggalAudit = tanggalIso(baris.tanggalAuditContoh);
  }

  return {
    fasilitas: {
      id: baris.id,
      nama: baris.nama,
      jenis: pastikan<JenisFasilitas>(baris.jenis, JENIS_FASILITAS, "jenis"),
      kecamatan: baris.kecamatan,
      status,
      skor,
      ringkasan: baris.ringkasan,
      tanggalAudit,
      lokasi: { lat: baris.lat, lng: baris.lng },
      sumberStatus,
    },
    audit,
  };
}

/** Semua fasilitas beserta status dan skornya, dalam urutan data contoh. */
export async function daftarFasilitas(): Promise<FasilitasTersimpan[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAG_FASILITAS);

  const baris = await db.fasilitas.findMany({
    include: sertakanAuditSelesaiTerbaru,
    orderBy: [{ urutan: "asc" }, { id: "asc" }],
  });
  return baris.map((b) => keFasilitas(b).fasilitas);
}

export type DetailFasilitas = {
  fasilitas: FasilitasTersimpan;
  audit: AuditFasilitas | undefined;
};

/** Satu fasilitas dan rincian audit "selesai" terbarunya; null kalau tidak ada. */
export async function detailFasilitas(id: string): Promise<DetailFasilitas | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAG_FASILITAS);

  return muatDetailFasilitas(id);
}

/** Versi tanpa cache Next, untuk skrip di luar Next (mis. scripts/cek-skor.ts). */
export async function muatDetailFasilitas(
  id: string,
): Promise<DetailFasilitas | null> {
  const baris = await db.fasilitas.findUnique({
    where: { id },
    include: sertakanAuditSelesaiTerbaru,
  });
  return baris ? keFasilitas(baris) : null;
}

/** Id semua fasilitas, untuk generateStaticParams. */
export async function idFasilitas(): Promise<string[]> {
  const baris = await db.fasilitas.findMany({
    select: { id: true },
    orderBy: [{ urutan: "asc" }, { id: "asc" }],
  });
  return baris.map((b) => b.id);
}
