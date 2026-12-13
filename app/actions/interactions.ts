"use server";

import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { MAX_REPORT_PHOTO_BYTES, reportSchema, type ReportFormFields } from "@/lib/report-schema";

export type ReportActionState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  success?: string;
};

function flattenIssues(issues: { path: PropertyKey[]; message: string }[]) {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}

function imageExtension(bytes: Uint8Array): "jpg" | "png" | "webp" | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (bytes.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => bytes[i] === b)) return "png";
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  ) return "webp";
  return null;
}

export async function createPublicReport(_previous: ReportActionState, formData: FormData): Promise<ReportActionState> {
  const institutionId = String(formData.get("institutionId") ?? "");
  const callback = /^\d+$/.test(institutionId) ? `/institutions/${institutionId}#form-laporan` : "/";
  const user = await requireRole(["public_user"], callback);

  const input: ReportFormFields = {
    institutionId,
    zoneId: String(formData.get("zoneId") ?? ""),
    judul: String(formData.get("judul") ?? ""),
    lokasi: String(formData.get("lokasi") ?? ""),
    deskripsi: String(formData.get("deskripsi") ?? ""),
    foto: formData.get("foto") as File,
  };
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return { fieldErrors: flattenIssues(parsed.error.issues) };
  if (parsed.data.foto.size > MAX_REPORT_PHOTO_BYTES) {
    return { fieldErrors: { foto: "Ukuran foto maksimal 5 MB" } };
  }

  const institutionIdNumber = Number(parsed.data.institutionId);
  const zoneId = Number(parsed.data.zoneId);
  const [institution, zone] = await Promise.all([
    prisma.institution.findFirst({ where: { id_institution: institutionIdNumber, status_aktif: true }, select: { id_institution: true } }),
    prisma.auditZone.findUnique({ where: { id_zone: zoneId }, select: { id_zone: true } }),
  ]);
  if (!institution) return { error: "Institusi tidak ditemukan atau tidak aktif." };
  if (!zone) return { fieldErrors: { zoneId: "Zona audit tidak valid" } };

  const bytes = new Uint8Array(await parsed.data.foto.arrayBuffer());
  const extension = imageExtension(bytes);
  if (!extension) return { fieldErrors: { foto: "Isi file bukan gambar JPG, PNG, atau WebP yang valid." } };

  const directory = path.join(process.cwd(), "public", "uploads", "reports");
  const filename = `${randomUUID()}.${extension}`;
  const absolutePath = path.join(directory, filename);
  const publicPath = `/uploads/reports/${filename}`;
  await mkdir(directory, { recursive: true });
  await writeFile(absolutePath, bytes, { flag: "wx" });

  try {
    await prisma.publicReport.create({
      data: {
        id_user: user.id,
        id_institution: institutionIdNumber,
        id_zone: zoneId,
        judul_kendala: parsed.data.judul,
        detail_lokasi: parsed.data.lokasi,
        deskripsi: parsed.data.deskripsi,
        foto_bukti_url: publicPath,
        status_laporan: "menunggu",
      },
    });
  } catch {
    await rm(absolutePath, { force: true });
    return { error: "Laporan gagal disimpan. Silakan coba lagi." };
  }

  revalidatePath(callback.split("#")[0]);
  revalidatePath("/my-reports");
  return { success: "Laporan kendala berhasil dikirim dan menunggu tinjauan auditor." };
}

export async function toggleReportConfirmation(reportId: number) {
  const user = await requireRole(["public_user"], "/");
  if (!Number.isSafeInteger(reportId) || reportId < 1) throw new Error("Laporan tidak valid.");

  const report = await prisma.publicReport.findFirst({
    where: { id_report: reportId, status_laporan: { in: ["ditinjau", "terjadwal", "selesai"] } },
    select: { id_institution: true, id_user: true },
  });
  if (!report || report.id_user === user.id) throw new Error("Laporan ini tidak dapat dikonfirmasi.");

  const key = { id_report_id_user: { id_report: reportId, id_user: user.id } };
  const existing = await prisma.reportConfirmation.findUnique({ where: key });
  if (existing) {
    await prisma.reportConfirmation.delete({ where: key });
  } else {
    try {
      await prisma.reportConfirmation.create({ data: { id_report: reportId, id_user: user.id } });
    } catch (error) {
      if (!(error && typeof error === "object" && "code" in error && error.code === "P2002")) throw error;
    }
  }

  const [confirmed, count] = await Promise.all([
    prisma.reportConfirmation.findUnique({ where: key }),
    prisma.reportConfirmation.count({ where: { id_report: reportId } }),
  ]);
  revalidatePath(`/institutions/${report.id_institution}`);
  return { confirmed: !!confirmed, count };
}

export async function toggleSavedInstitution(institutionId: number) {
  const user = await requireRole(["public_user"], "/");
  if (!Number.isSafeInteger(institutionId) || institutionId < 1) throw new Error("Institusi tidak valid.");

  const institution = await prisma.institution.findFirst({
    where: { id_institution: institutionId, status_aktif: true },
    select: { id_institution: true },
  });
  if (!institution) throw new Error("Institusi tidak ditemukan.");

  const key = { id_user_id_institution: { id_user: user.id, id_institution: institutionId } };
  const existing = await prisma.savedInstitution.findUnique({ where: key });
  let saved: boolean;
  if (existing) {
    await prisma.savedInstitution.deleteMany({ where: { id_user: user.id, id_institution: institutionId } });
    saved = false;
  } else {
    try {
      await prisma.savedInstitution.create({ data: { id_user: user.id, id_institution: institutionId } });
      saved = true;
    } catch (error) {
      if (!(error && typeof error === "object" && "code" in error && error.code === "P2002")) throw error;
      saved = true;
    }
  }

  revalidatePath("/");
  revalidatePath(`/institutions/${institutionId}`);
  revalidatePath("/saved");
  return { saved };
}
