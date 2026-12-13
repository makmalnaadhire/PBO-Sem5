"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  encrypt,
  homeForRole,
  safeCallback,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  type Role,
} from "@/lib/session";

export type AuthState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  success?: string;
};

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Email tidak valid"),
  password: z.string().min(1, "Kata sandi wajib diisi"),
});

const registerSchema = z
  .object({
    nama: z.string().trim().min(2, "Nama minimal 2 karakter").max(100, "Nama maksimal 100 karakter"),
    email: z.string().trim().toLowerCase().email("Email tidak valid").max(100, "Email maksimal 100 karakter"),
    password: z.string().min(8, "Kata sandi minimal 8 karakter").max(72, "Kata sandi maksimal 72 karakter"),
    konfirmasi: z.string(),
    tipe: z.enum(["public_user", "auditor"], "Pilih jenis akun"),
    kredensial_url: z.string().trim().optional(),
  })
  .refine((v) => v.password === v.konfirmasi, {
    path: ["konfirmasi"],
    message: "Konfirmasi kata sandi tidak sama",
  })
  .superRefine((v, ctx) => {
    if (v.tipe !== "auditor") return;
    const url = v.kredensial_url ?? "";
    let valid = false;
    try {
      const parsed = new URL(url);
      valid = parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      valid = false;
    }
    if (!valid) {
      ctx.addIssue({
        code: "custom",
        path: ["kredensial_url"],
        message: "Tautan kredensial wajib diisi (URL http/https)",
      });
    }
  });

function flatten(issues: z.core.$ZodIssue[]) {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

async function startSession(userId: number, role: Role) {
  const token = await encrypt({ userId, role });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { fieldErrors: flatten(parsed.error.issues) };

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  const ok = user ? await bcrypt.compare(parsed.data.password, user.password) : false;
  if (!user || !ok) return { error: "Email atau kata sandi salah" };

  if (user.status_akun === "pending") {
    return { error: "Akun auditor Anda masih menunggu persetujuan Super Admin." };
  }
  if (user.status_akun === "rejected") {
    return { error: "Pendaftaran akun auditor Anda ditolak oleh Super Admin." };
  }
  if (user.status_akun === "nonaktif") {
    return { error: "Akun Anda dinonaktifkan." };
  }

  await startSession(user.id_user, user.role);
  redirect(safeCallback(formData.get("callbackUrl")?.toString()) ?? homeForRole(user.role));
}

export async function register(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = registerSchema.safeParse({
    nama: formData.get("nama"),
    email: formData.get("email"),
    password: formData.get("password"),
    konfirmasi: formData.get("konfirmasi"),
    tipe: formData.get("tipe"),
    kredensial_url: formData.get("kredensial_url") ?? undefined,
  });
  if (!parsed.success) return { fieldErrors: flatten(parsed.error.issues) };

  const { nama, email, password, tipe, kredensial_url } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { fieldErrors: { email: "Email sudah terdaftar" } };

  const hash = await bcrypt.hash(password, 10);

  if (tipe === "auditor") {
    await prisma.user.create({
      data: {
        nama,
        email,
        password: hash,
        role: "auditor",
        status_akun: "pending",
        kredensial_url,
      },
    });
    return {
      success:
        "Pendaftaran auditor berhasil. Akun Anda berstatus pending dan baru dapat masuk setelah disetujui Super Admin.",
    };
  }

  const user = await prisma.user.create({
    data: { nama, email, password: hash, role: "public_user", status_akun: "active" },
  });
  await startSession(user.id_user, user.role);
  redirect(safeCallback(formData.get("callbackUrl")?.toString()) ?? "/");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/");
}
