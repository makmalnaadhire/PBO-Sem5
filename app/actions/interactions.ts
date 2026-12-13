"use server";

import { rm } from "node:fs/promises";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { EvidenceUploadError, saveEvidenceImage } from "@/lib/image-storage";
import { reportSchema, type ReportFormFields } from "@/lib/report-schema";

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
  const institutionIdNumber = Number(parsed.data.institutionId);
  const zoneId = Number(parsed.data.zoneId);
  const [institution, zone] = await Promise.all([
    prisma.institution.findFirst({ where: { id_institution: institutionIdNumber, status_aktif: true }, select: { id_institution: true } }),
    prisma.auditZone.findUnique({ where: { id_zone: zoneId }, select: { id_zone: true } }),
  ]);
  if (!institution) return { error: "Institusi tidak ditemukan atau tidak aktif." };
  if (!zone) return { fieldErrors: { zoneId: "Zona audit tidak valid" } };

  let upload: Awaited<ReturnType<typeof saveEvidenceImage>>;
  try {
    upload = await saveEvidenceImage(parsed.data.foto, "reports");
  } catch (error) {
    if (error instanceof EvidenceUploadError) return { fieldErrors: { foto: error.message } };
    return { error: "Foto bukti gagal disimpan. Silakan coba lagi." };
  }

  try {
    await prisma.publicReport.create({
      data: {
        id_user: user.id,
        id_institution: institutionIdNumber,
        id_zone: zoneId,
        judul_kendala: parsed.data.judul,
        detail_lokasi: parsed.data.lokasi,
        deskripsi: parsed.data.deskripsi,
        foto_bukti_url: upload.publicPath,
        status_laporan: "menunggu",
      },
    });
  } catch {
    await rm(upload.absolutePath, { force: true });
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
