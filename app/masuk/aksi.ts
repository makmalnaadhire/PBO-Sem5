"use server";

import { redirect } from "next/navigation";
import {
  buatSesi,
  cocokSandi,
  hapusSesi,
  hashSandi,
  tujuanAman,
} from "@/lib/auth";
import { db } from "@/lib/db";

export type HasilMasuk = { pesan: string; email: string } | null;

const PESAN_GAGAL = "Email atau kata sandi salah.";

// Hash pengganti saat email tidak terdaftar, supaya waktu respons tidak
// membocorkan apakah email ada.
let hashPengganti: Promise<string> | undefined;

export async function masuk(
  _sebelumnya: HasilMasuk,
  formData: FormData,
): Promise<HasilMasuk> {
  const emailMentah = formData.get("email");
  const sandi = formData.get("sandi");
  const email = typeof emailMentah === "string" ? emailMentah.trim().toLowerCase() : "";
  const gagal = { pesan: PESAN_GAGAL, email: email.slice(0, 254) };

  if (!email || email.length > 254 || typeof sandi !== "string" || !sandi || sandi.length > 200) {
    return gagal;
  }

  const pengguna = await db.pengguna.findUnique({
    where: { email },
    select: { id: true, peran: true, hashPassword: true },
  });
  hashPengganti ??= hashSandi("bukan-sandi-siapa-pun");
  const cocok = await cocokSandi(sandi, pengguna?.hashPassword ?? (await hashPengganti));
  if (!pengguna || !cocok) return gagal;

  await buatSesi(pengguna.id);

  const ke = tujuanAman(formData.get("ke"));
  redirect(ke ?? (pengguna.peran === "publik" ? "/" : "/dashboard"));
}

export async function keluar(): Promise<void> {
  await hapusSesi();
  redirect("/");
}
