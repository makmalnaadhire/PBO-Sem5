// Akses data form audit. Sengaja tanpa "use cache": draf berubah tiap kali
// disimpan dan harus selalu dibaca segar.
import { db } from "@/lib/db";
import type { ButirForm } from "@/lib/form-audit";
import {
  KATEGORI,
  type HasilButir,
  type KategoriId,
} from "@/lib/types";

export const AUDITOR_DEMO = "[NAMA AUDITOR]";

const KATEGORI_ID: readonly string[] = KATEGORI.map((k) => k.id);
const HASIL_SAH: readonly string[] = ["ya", "tidak", "tidak-berlaku"];

export type DrafAudit = {
  fasilitas: { id: string; nama: string };
  auditId: string;
  diperbaruiPada: string;
  butir: ButirForm[];
};

/**
 * Audit "draf" fasilitas; dibuat baru bila belum ada, dengan HasilButir
 * kosong (hasil null) untuk semua ButirTemplate. null kalau fasilitas tidak ada.
 */
export async function bukaDrafAudit(fasilitasId: string): Promise<DrafAudit | null> {
  const fasilitas = await db.fasilitas.findUnique({
    where: { id: fasilitasId },
    select: { id: true, nama: true },
  });
  if (!fasilitas) return null;

  const template = await db.butirTemplate.findMany({ select: { id: true } });

  let audit = await db.audit.findFirst({
    where: { fasilitasId, status: "draf" },
    orderBy: { updatedAt: "desc" },
  });
  if (!audit) {
    audit = await db.audit.create({
      data: {
        fasilitasId,
        auditor: AUDITOR_DEMO,
        tanggal: new Date(),
        status: "draf",
        hasil: { create: template.map((t) => ({ templateId: t.id })) },
      },
    });
  } else {
    // Draf lama: lengkapi butir template yang ditambahkan setelah draf dibuat.
    const ada = new Set(
      (
        await db.hasilButir.findMany({
          where: { auditId: audit.id },
          select: { templateId: true },
        })
      ).map((h) => h.templateId),
    );
    const kurang = template.filter((t) => !ada.has(t.id));
    if (kurang.length > 0) {
      await db.hasilButir.createMany({
        data: kurang.map((t) => ({ auditId: audit!.id, templateId: t.id })),
      });
    }
  }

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
    auditId: audit.id,
    diperbaruiPada: audit.updatedAt.toISOString(),
    butir,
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
