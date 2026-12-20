"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { penggunaDenganPeran } from "@/lib/auth";
import { db } from "@/lib/db";
import type { HasilTinjau } from "@/lib/jenis-laporan";
import { PERAN_AUDIT } from "@/lib/peran";
import { TAG_FASILITAS } from "@/lib/queries";

const PESAN_DITOLAK = "Anda harus masuk sebagai auditor atau admin untuk meninjau laporan.";

const skemaId = z.string().min(1).max(100);

async function tinjau(
  id: unknown,
  statusBaru: "diterima" | "ditolak",
): Promise<HasilTinjau> {
  const pengguna = await penggunaDenganPeran(...PERAN_AUDIT);
  if (!pengguna) return { ok: false, pesan: PESAN_DITOLAK };

  const idSah = skemaId.safeParse(id);
  if (!idSah.success) return { ok: false, pesan: "Laporan tidak dikenal." };

  // Ubah hanya bila masih "menunggu": klik ganda atau dua peninjau
  // berbarengan tidak saling menimpa; yang kalah mendapat count 0.
  const { count } = await db.laporan.updateMany({
    where: { id: idSah.data, status: "menunggu" },
    data: {
      status: statusBaru,
      ditinjauOlehId: pengguna.id,
      ditinjauPada: new Date(),
    },
  });

  if (count === 0) {
    refresh();
    return {
      ok: false,
      pesan: "Laporan ini sudah ditinjau atau tidak ditemukan.",
    };
  }

  updateTag(TAG_FASILITAS);
  return {
    ok: true,
    pesan: statusBaru === "diterima" ? "Laporan diterima." : "Laporan ditolak.",
  };
}

export async function terimaLaporan(id: unknown): Promise<HasilTinjau> {
  return tinjau(id, "diterima");
}

export async function tolakLaporan(id: unknown): Promise<HasilTinjau> {
  return tinjau(id, "ditolak");
}
