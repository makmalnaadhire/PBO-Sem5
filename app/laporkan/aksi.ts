"use server";

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { penggunaSaatIni } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  BATAS_MENUNGGU,
  FASILITAS_LAINNYA,
  JENIS_LAPORAN,
  URAIAN_MAKS,
  URAIAN_MIN,
  type HasilKirimLaporan,
  type KolomLaporan,
} from "@/lib/jenis-laporan";
import { KATEGORI } from "@/lib/types";

// Server action bisa dipanggil langsung lewat HTTP: sesi diperiksa di baris
// pertama dan semua masukan divalidasi ulang di sini. Pelapor selalu diambil
// dari sesi, tidak pernah dari formData.

const PESAN_BELUM_MASUK = "Masuk atau daftar untuk mengirim laporan.";

const skema = z.object({
  fasilitas: z
    .string({ error: "Pilih fasilitas." })
    .trim()
    .min(1, { error: "Pilih fasilitas." })
    .max(100, { error: "Fasilitas tidak dikenal." }),
  jenis: z.enum(
    JENIS_LAPORAN.map((j) => j.value) as [string, ...string[]],
    { error: "Pilih jenis laporan." },
  ),
  kategori: z
    .enum(KATEGORI.map((k) => k.id) as [string, ...string[]], {
      error: "Kategori tidak dikenal.",
    })
    .nullable(),
  uraian: z
    .string({ error: "Uraian wajib diisi." })
    .trim()
    .min(URAIAN_MIN, { error: `Uraian minimal ${URAIAN_MIN} karakter.` })
    .max(URAIAN_MAKS, { error: `Uraian paling banyak ${URAIAN_MAKS} karakter.` }),
});

function teks(formData: FormData, nama: string): string {
  const nilai = formData.get(nama);
  return typeof nilai === "string" ? nilai : "";
}

export async function kirimLaporan(
  _sebelumnya: HasilKirimLaporan,
  formData: FormData,
): Promise<HasilKirimLaporan> {
  const pengguna = await penggunaSaatIni();
  const isian: Record<KolomLaporan, string> = {
    fasilitas: teks(formData, "fasilitas").slice(0, 100),
    jenis: teks(formData, "jenis").slice(0, 50),
    kategori: teks(formData, "kategori").slice(0, 50),
    uraian: teks(formData, "uraian").slice(0, 2000),
  };
  const gagal = (
    pesan: string,
    galat: Partial<Record<KolomLaporan, string>> = {},
  ): HasilKirimLaporan => ({ ok: false, pesan, galat, isian });

  if (!pengguna) return gagal(PESAN_BELUM_MASUK);

  const hasil = skema.safeParse({
    fasilitas: isian.fasilitas,
    jenis: isian.jenis,
    kategori: isian.kategori.trim() === "" ? null : isian.kategori,
    uraian: teks(formData, "uraian"),
  });
  if (!hasil.success) {
    const galat: Partial<Record<KolomLaporan, string>> = {};
    for (const masalah of hasil.error.issues) {
      const kolom = masalah.path[0];
      if (
        (kolom === "fasilitas" || kolom === "jenis" || kolom === "kategori" || kolom === "uraian") &&
        !galat[kolom]
      ) {
        galat[kolom] = masalah.message;
      }
    }
    return gagal("Laporan belum terkirim. Periksa isian yang ditandai di bawah.", galat);
  }
  const data = hasil.data;

  let fasilitasId: string | null = null;
  if (data.fasilitas !== FASILITAS_LAINNYA) {
    const ada = await db.fasilitas.findUnique({
      where: { id: data.fasilitas },
      select: { id: true },
    });
    if (!ada) {
      return gagal("Laporan belum terkirim. Periksa isian yang ditandai di bawah.", {
        fasilitas: "Fasilitas tidak ditemukan.",
      });
    }
    fasilitasId = ada.id;
  }

  if (data.jenis === "belum-terdaftar" && fasilitasId !== null) {
    return gagal("Laporan belum terkirim. Periksa isian yang ditandai di bawah.", {
      jenis:
        "Jenis “Fasilitas belum terdaftar” hanya untuk fasilitas yang tidak ada di daftar. Pilih “Fasilitas tidak ada di daftar”, atau ganti jenis laporan.",
    });
  }

  // Cek batas dan tulis dalam SATU pernyataan SQL, supaya permintaan paralel
  // tidak bisa sama-sama lolos hitungan lalu menulis (hitung-lalu-tulis
  // terpisah tidak atomik). SQLite mengeksekusi satu pernyataan tulis
  // secara serial; 0 baris berarti batas sudah tercapai.
  const sekarang = new Date().toISOString().replace("Z", "+00:00");
  const tertulis = await db.$executeRaw`
    INSERT INTO "Laporan"
      ("id", "penggunaId", "fasilitasId", "jenis", "kategori", "uraian", "status", "createdAt")
    SELECT ${randomUUID()}, ${pengguna.id}, ${fasilitasId}, ${data.jenis},
           ${data.kategori}, ${data.uraian}, 'menunggu', ${sekarang}
    WHERE (
      SELECT COUNT(*) FROM "Laporan"
      WHERE "penggunaId" = ${pengguna.id} AND "status" = 'menunggu'
    ) < ${BATAS_MENUNGGU}`;

  if (tertulis === 0) {
    return gagal(
      `Anda sudah memiliki ${BATAS_MENUNGGU} laporan yang menunggu tinjauan. Tunggu sampai ada yang ditinjau sebelum mengirim laporan baru.`,
    );
  }

  return {
    ok: true,
    pesan: "Laporan terkirim, menunggu tinjauan auditor",
    galat: {},
    isian: { fasilitas: "", jenis: "", kategori: "", uraian: "" },
  };
}
