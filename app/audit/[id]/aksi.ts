"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { penggunaDenganPeran } from "@/lib/auth";
import { db } from "@/lib/db";
import { BATAS_CATATAN, type HasilAksi } from "@/lib/form-audit";
import { adalahPelanggaranUnik } from "@/lib/galat-db";
import { PERAN_AUDIT } from "@/lib/peran";
import { TAG_FASILITAS } from "@/lib/queries";

// Server action bisa dipanggil langsung lewat HTTP, jadi peran pengguna
// diperiksa di baris pertama setiap action, dan semua masukan divalidasi
// ulang di sini, bukan hanya di form.

const skemaAuditId = z.string().min(1).max(100);
const skemaFasilitasId = z.string().min(1).max(100);

const PESAN_DITOLAK =
  "Anda harus masuk sebagai auditor atau admin untuk mengisi audit.";

/**
 * Membuat audit "draf" untuk fasilitas, lalu redirect ke form-nya.
 * Kalau fasilitas sudah punya draf, draf itu yang dipakai (tidak dibuat baru).
 * Index unik parsial Audit_satu_draf_per_fasilitas menjamin paling banyak
 * satu draf per fasilitas; bila dua permintaan berbarengan, yang kalah
 * mendapat pelanggaran unik dan diarahkan ke draf yang sudah ada.
 */
export async function mulaiAudit(
  fasilitasId: unknown,
): Promise<{ pesan: string }> {
  const pengguna = await penggunaDenganPeran(...PERAN_AUDIT);
  if (!pengguna) return { pesan: PESAN_DITOLAK };

  const id = skemaFasilitasId.safeParse(fasilitasId);
  if (!id.success) return { pesan: "Fasilitas tidak dikenal." };

  const fasilitas = await db.fasilitas.findUnique({
    where: { id: id.data },
    select: { id: true },
  });
  if (!fasilitas) return { pesan: "Fasilitas tidak ditemukan." };

  try {
    await db.$transaction(async (tx) => {
      const ada = await tx.audit.findFirst({
        where: { fasilitasId: fasilitas.id, status: "draf" },
        select: { id: true },
      });
      if (ada) return;

      const template = await tx.butirTemplate.findMany({ select: { id: true } });
      await tx.audit.create({
        data: {
          fasilitasId: fasilitas.id,
          auditor: pengguna.nama,
          penggunaId: pengguna.id,
          tanggal: new Date(),
          status: "draf",
          hasil: { create: template.map((t) => ({ templateId: t.id })) },
        },
      });
    });
  } catch (e) {
    // Draf sudah ada (dibuat permintaan lain): pakai draf itu.
    if (!adalahPelanggaranUnik(e)) throw e;
  }

  redirect(`/audit/${fasilitas.id}`);
}

const skemaIsian = z
  .array(
    z.object({
      templateId: z.string().min(1).max(100),
      hasil: z
        .enum(["ya", "tidak", "tidak-berlaku"], {
          error: "Pilih Ya, Tidak, atau Tidak berlaku.",
        })
        .nullable(),
      nilai: z
        .number({ error: "Hasil ukur harus berupa angka." })
        .positive({ error: "Hasil ukur harus lebih dari 0." })
        .nullable(),
      catatan: z
        .string({ error: "Catatan harus berupa teks." })
        .max(BATAS_CATATAN, {
          error: `Catatan paling banyak ${BATAS_CATATAN} karakter.`,
        })
        .nullable(),
    }),
  )
  .max(500);

type Galat = NonNullable<Extract<HasilAksi, { ok: false }>["galat"]>;

export async function simpanDraf(
  auditId: string,
  isian: unknown,
): Promise<HasilAksi> {
  if (!(await penggunaDenganPeran(...PERAN_AUDIT))) {
    return { ok: false, pesan: PESAN_DITOLAK };
  }

  const id = skemaAuditId.safeParse(auditId);
  if (!id.success) return { ok: false, pesan: "Audit tidak dikenal." };

  const audit = await db.audit.findUnique({
    where: { id: id.data },
    select: {
      status: true,
      hasil: { select: { templateId: true, template: { select: { satuan: true } } } },
    },
  });
  if (!audit) return { ok: false, pesan: "Audit tidak ditemukan." };
  if (audit.status !== "draf") {
    return {
      ok: false,
      pesan: "Audit ini sudah diselesaikan dan tidak dapat diubah lagi.",
    };
  }

  const hasilParse = skemaIsian.safeParse(isian);
  if (!hasilParse.success) {
    const galat: Galat = {};
    const mentah = Array.isArray(isian) ? isian : [];
    for (const masalah of hasilParse.error.issues) {
      const [indeks, kolom] = masalah.path;
      const templateId = (mentah[indeks as number] as { templateId?: unknown })
        ?.templateId;
      if (
        typeof templateId === "string" &&
        (kolom === "hasil" || kolom === "nilai" || kolom === "catatan")
      ) {
        (galat[templateId] ??= {})[kolom] = masalah.message;
      }
    }
    return {
      ok: false,
      pesan: "Draf belum tersimpan. Periksa isian yang ditandai di bawah.",
      galat,
    };
  }

  const satuanPerButir = new Map(
    audit.hasil.map((h) => [h.templateId, h.template.satuan]),
  );
  const galat: Galat = {};
  const dilihat = new Set<string>();
  for (const b of hasilParse.data) {
    if (!satuanPerButir.has(b.templateId) || dilihat.has(b.templateId)) {
      return {
        ok: false,
        pesan: "Draf belum tersimpan: ada butir yang bukan bagian dari audit ini.",
      };
    }
    dilihat.add(b.templateId);
    if (b.nilai !== null && !satuanPerButir.get(b.templateId)) {
      galat[b.templateId] = { nilai: "Butir ini tidak memiliki hasil ukur." };
    }
  }
  if (Object.keys(galat).length > 0) {
    return {
      ok: false,
      pesan: "Draf belum tersimpan. Periksa isian yang ditandai di bawah.",
      galat,
    };
  }

  const disimpanPada = new Date();
  await db.$transaction([
    ...hasilParse.data.map((b) =>
      db.hasilButir.update({
        where: { auditId_templateId: { auditId: id.data, templateId: b.templateId } },
        data: {
          hasil: b.hasil,
          nilai: b.nilai,
          catatan: b.catatan?.trim() ? b.catatan.trim() : null,
        },
      }),
    ),
    db.audit.update({
      where: { id: id.data },
      data: { updatedAt: disimpanPada },
    }),
  ]);

  return { ok: true, disimpanPada: disimpanPada.toISOString() };
}

export async function selesaikanAudit(auditId: string): Promise<HasilAksi> {
  if (!(await penggunaDenganPeran(...PERAN_AUDIT))) {
    return { ok: false, pesan: PESAN_DITOLAK };
  }

  const id = skemaAuditId.safeParse(auditId);
  if (!id.success) return { ok: false, pesan: "Audit tidak dikenal." };

  const audit = await db.audit.findUnique({
    where: { id: id.data },
    select: {
      fasilitasId: true,
      status: true,
      hasil: { select: { hasil: true } },
    },
  });
  if (!audit) return { ok: false, pesan: "Audit tidak ditemukan." };
  if (audit.status !== "draf") {
    return { ok: false, pesan: "Audit ini sudah diselesaikan sebelumnya." };
  }

  const kosong = audit.hasil.filter((h) => h.hasil === null).length;
  if (audit.hasil.length === 0 || kosong > 0) {
    return {
      ok: false,
      pesan: `Audit belum dapat diselesaikan: ${kosong} butir belum diisi.`,
    };
  }

  await db.audit.update({
    where: { id: id.data },
    data: { status: "selesai", tanggal: new Date() },
  });

  // Semua query fasilitas (beranda, peta, detail) memakai satu tag ini.
  // updateTag langsung mengosongkan cache, jadi halaman detail tujuan
  // redirect sudah memakai hasil audit baru (bukan data lama).
  updateTag(TAG_FASILITAS);
  redirect(`/fasilitas/${audit.fasilitasId}`);
}
