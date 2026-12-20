// Akses baca data form audit. Sengaja tanpa "use cache": draf berubah tiap
// kali disimpan dan harus selalu dibaca segar. Modul ini tidak menulis ke
// database; pembuatan draf ada di server action mulaiAudit.
import { db } from "@/lib/db";
import type { ButirForm } from "@/lib/form-audit";
import {
  KATEGORI,
  type HasilButir,
  type KategoriId,
} from "@/lib/types";

const KATEGORI_ID: readonly string[] = KATEGORI.map((k) => k.id);
const HASIL_SAH: readonly string[] = ["ya", "tidak", "tidak-berlaku"];

export type DrafAudit = {
  auditId: string;
  diperbaruiPada: string;
  butir: ButirForm[];
};

export type HalamanAudit = {
  fasilitas: { id: string; nama: string };
  /** null bila fasilitas belum punya audit "draf". */
  draf: DrafAudit | null;
};

/**
 * Hanya membaca: fasilitas beserta audit "draf" terbarunya bila ada.
 * null kalau fasilitas tidak ada.
 */
export async function bacaDrafAudit(
  fasilitasId: string,
): Promise<HalamanAudit | null> {
  const fasilitas = await db.fasilitas.findUnique({
    where: { id: fasilitasId },
    select: { id: true, nama: true },
  });
  if (!fasilitas) return null;

  const audit = await db.audit.findFirst({
    where: { fasilitasId, status: "draf" },
    orderBy: { updatedAt: "desc" },
    select: { id: true, updatedAt: true },
  });
  if (!audit) return { fasilitas, draf: null };

  const hasil = await db.hasilButir.findMany({
    where: { auditId: audit.id },
    include: { template: true },
  });

  const butir = hasil
    .map(
      (h): ButirForm => ({
        templateId: h.templateId,
        kode: h.template.kode,
        kategori: h.template.kategori as KategoriId,
        teks: h.template.teks,
        kritis: h.template.kritis,
        satuan: h.template.satuan,
        operator:
          h.template.operator === "gte" || h.template.operator === "lte"
            ? h.template.operator
            : null,
        batas: h.template.batas,
        syaratTeks: h.template.syaratTeks,
        hasil:
          h.hasil !== null && HASIL_SAH.includes(h.hasil)
            ? (h.hasil as HasilButir)
            : null,
        nilai: h.nilai,
        catatan: h.catatan,
      }),
    )
    .filter((b) => KATEGORI_ID.includes(b.kategori))
    .sort(
      (a, b) =>
        KATEGORI_ID.indexOf(a.kategori) - KATEGORI_ID.indexOf(b.kategori) ||
        urutanKode(a.kode) - urutanKode(b.kode),
    );

  return {
    fasilitas,
    draf: {
      auditId: audit.id,
      diperbaruiPada: audit.updatedAt.toISOString(),
      butir,
    },
  };
}

/** "2.10" diurutkan setelah "2.9". */
function urutanKode(kode: string) {
  return Number(kode.split(".")[1] ?? 0);
}

/** Apakah fasilitas punya audit "draf" yang belum selesai. */
export async function adaDrafAudit(fasilitasId: string): Promise<boolean> {
  const jumlah = await db.audit.count({
    where: { fasilitasId, status: "draf" },
  });
  return jumlah > 0;
}
