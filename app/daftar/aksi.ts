"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { buatSesi, hashSandi } from "@/lib/auth";
import { db } from "@/lib/db";
import { adalahPelanggaranUnik } from "@/lib/galat-db";

export type KolomDaftar = "nama" | "email" | "sandi" | "konfirmasi";

export type HasilDaftar = {
  pesan: string;
  galat: Partial<Record<KolomDaftar, string>>;
  isian: { nama: string; email: string };
} | null;

const skemaDaftar = z
  .object({
    nama: z
      .string()
      .trim()
      .min(1, { error: "Isi nama Anda." })
      .max(100, { error: "Nama paling banyak 100 karakter." }),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(254, { error: "Email terlalu panjang." })
      .pipe(z.email({ error: "Tulis email yang sah, mis. nama@contoh.com." })),
    sandi: z
      .string()
      .min(8, { error: "Kata sandi minimal 8 karakter." })
      .max(200, { error: "Kata sandi paling banyak 200 karakter." }),
    konfirmasi: z.string(),
  })
  .refine((d) => d.sandi === d.konfirmasi, {
    path: ["konfirmasi"],
    error: "Konfirmasi kata sandi tidak sama.",
  });

const PESAN_EMAIL_DIPAKAI = "Email ini sudah terdaftar. Silakan masuk dengan email tersebut.";

export async function daftar(
  _sebelumnya: HasilDaftar,
  formData: FormData,
): Promise<HasilDaftar> {
  const mentah = {
    nama: formData.get("nama"),
    email: formData.get("email"),
    sandi: formData.get("sandi"),
    konfirmasi: formData.get("konfirmasi"),
  };
  const isian = {
    nama: typeof mentah.nama === "string" ? mentah.nama.slice(0, 100) : "",
    email: typeof mentah.email === "string" ? mentah.email.slice(0, 254) : "",
  };

  const hasil = skemaDaftar.safeParse(mentah);
  if (!hasil.success) {
    const galat: Partial<Record<KolomDaftar, string>> = {};
    for (const masalah of hasil.error.issues) {
      const kolom = masalah.path[0] as KolomDaftar;
      galat[kolom] ??= masalah.message;
    }
    return { pesan: "Akun belum dibuat. Periksa isian yang ditandai.", galat, isian };
  }

  const { nama, email, sandi } = hasil.data;
  const ada = await db.pengguna.findUnique({ where: { email }, select: { id: true } });
  if (ada) {
    return { pesan: PESAN_EMAIL_DIPAKAI, galat: { email: PESAN_EMAIL_DIPAKAI }, isian };
  }

  let penggunaId: string;
  try {
    const baru = await db.pengguna.create({
      // Pendaftaran mandiri SELALU peran "publik".
      data: { nama, email, hashPassword: await hashSandi(sandi), peran: "publik" },
      select: { id: true },
    });
    penggunaId = baru.id;
  } catch (e) {
    if (adalahPelanggaranUnik(e)) {
      return { pesan: PESAN_EMAIL_DIPAKAI, galat: { email: PESAN_EMAIL_DIPAKAI }, isian };
    }
    throw e;
  }

  await buatSesi(penggunaId);
  redirect("/");
}
