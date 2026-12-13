"use server";

import { rm } from "node:fs/promises";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { EvidenceUploadError, MAX_EVIDENCE_IMAGE_BYTES, saveEvidenceImage } from "@/lib/image-storage";
import { COMPLIANCE_LABEL, REPORT_STATUS_LABEL } from "@/lib/labels";
import { complianceFor, ITEM_SCORE, totalScore, type ResponseValue, type ScoredItem } from "@/lib/scoring";

const setupSchema = z.object({
  institutionId: z.string().regex(/^\d+$/, "Pilih institusi yang valid"),
  area: z.string().trim().min(3, "Cakupan area minimal 3 karakter").max(150, "Cakupan area maksimal 150 karakter"),
  period: z.string().trim().min(4, "Periode audit wajib diisi").max(50, "Periode audit maksimal 50 karakter"),
});

const responseValues = ["memenuhi", "sebagian", "tidak_memenuhi", "na"] as const;
const reviewSchema = z.object({
  reportId: z.coerce.number().int().positive(),
  status: z.enum(["ditinjau", "terjadwal", "ditolak"]),
  reason: z.string().trim().max(1000, "Alasan penolakan maksimal 1000 karakter").optional(),
}).superRefine((value, ctx) => {
  if (value.status === "ditolak" && !value.reason) {
    ctx.addIssue({ code: "custom", path: ["reason"], message: "Alasan penolakan wajib diisi." });
  }
});

export type AuditActionState = { error?: string; success?: string; fieldErrors?: Record<string, string> };

function fieldErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const result: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    if (!result[key]) result[key] = issue.message;
  }
  return result;
}

function selectedIds(formData: FormData, name: string) {
  return [...new Set(formData.getAll(name).map(String).filter((value) => /^\d+$/.test(value)).map(Number))];
}

export async function createAuditDraft(_previous: AuditActionState, formData: FormData): Promise<AuditActionState> {
  const parsed = setupSchema.safeParse({
    institutionId: formData.get("institutionId"),
    area: formData.get("area"),
    period: formData.get("period"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };

  const user = await requireRole(["auditor"], "/dashboard/auditor/audits/new");
  const institutionId = Number(parsed.data.institutionId);
  const institution = await prisma.institution.findFirst({
    where: { id_institution: institutionId, status_aktif: true },
    select: { id_institution: true },
  });
  if (!institution) return { error: "Institusi tidak ditemukan atau tidak aktif." };

  const reportIds = selectedIds(formData, "reportIds");
  if (reportIds.length) {
    const validReports = await prisma.publicReport.count({
      where: {
        id_report: { in: reportIds },
        id_institution: institutionId,
        id_audit: null,
        status_laporan: { in: ["menunggu", "ditinjau", "terjadwal"] },
      },
    });
    if (validReports !== reportIds.length) return { error: "Pastikan laporan yang dipilih berasal dari institusi ini dan belum ditautkan ke audit lain." };
  }

  const audit = await prisma.$transaction(async (tx) => {
    const created = await tx.audit.create({
      data: {
        id_institution: institutionId,
        id_auditor: user.id,
        area_cakupan: parsed.data.area,
        periode_audit: parsed.data.period,
        status_audit: "draft",
      },
    });
    if (reportIds.length) {
      await tx.publicReport.updateMany({ where: { id_report: { in: reportIds } }, data: { id_audit: created.id_audit } });
    }
    return created;
  });

  revalidatePath("/dashboard/auditor");
  redirect(`/dashboard/auditor/audits/${audit.id_audit}`);
}

export async function updatePublicReportReview(_previous: AuditActionState, formData: FormData): Promise<AuditActionState> {
  const parsed = reviewSchema.safeParse({
    reportId: formData.get("reportId"),
    status: formData.get("status"),
    reason: String(formData.get("reason") ?? ""),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  await requireRole(["auditor"], "/dashboard/auditor");

  const report = await prisma.publicReport.findUnique({ where: { id_report: parsed.data.reportId }, select: { id_institution: true, status_laporan: true } });
  if (!report || !["menunggu", "ditinjau", "terjadwal"].includes(report.status_laporan)) {
    return { error: "Laporan ini tidak lagi tersedia untuk ditinjau." };
  }
  const update = await prisma.publicReport.updateMany({
    where: { id_report: parsed.data.reportId, status_laporan: { in: ["menunggu", "ditinjau", "terjadwal"] } },
    data: {
      status_laporan: parsed.data.status,
      alasan_tolak: parsed.data.status === "ditolak" ? parsed.data.reason : null,
      ...(parsed.data.status === "ditolak" ? { id_audit: null } : {}),
    },
  });
  if (!update.count) return { error: "Status laporan sudah berubah. Muat ulang antrean." };

  revalidatePath("/dashboard/auditor");
  revalidatePath(`/institutions/${report.id_institution}`);
  revalidatePath("/my-reports");
  return { success: `Status laporan berhasil diubah menjadi ${REPORT_STATUS_LABEL[parsed.data.status]}.` };
}

export async function saveAudit(_previous: AuditActionState, formData: FormData): Promise<AuditActionState> {
  const rawId = String(formData.get("auditId") ?? "");
  if (!/^\d+$/.test(rawId)) return { error: "ID audit tidak valid." };
  const auditId = Number(rawId);
  const callback = `/dashboard/auditor/audits/${auditId}`;
  const user = await requireRole(["auditor"], callback);
  const audit = await prisma.audit.findFirst({
    where: { id_audit: auditId, id_auditor: user.id },
    include: { institution: { select: { id_institution: true } }, responses: true },
  });
  if (!audit) return { error: "Audit tidak ditemukan." };
  if (audit.status_audit === "published") return { error: "Audit yang sudah dipublikasikan tidak dapat diubah." };

  const parsed = setupSchema.safeParse({
    institutionId: String(audit.id_institution),
    area: formData.get("area"),
    period: formData.get("period"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const recommendationResult = z.string().trim().max(5000, "Rekomendasi maksimal 5000 karakter").safeParse(formData.get("recommendation") ?? "");
  if (!recommendationResult.success) return { fieldErrors: { recommendation: recommendationResult.error.issues[0]?.message ?? "Rekomendasi tidak valid." } };
  const recommendation = recommendationResult.data || null;

  const indicators = await prisma.checklistIndicator.findMany({
    where: { status_aktif: true },
    include: { zone: true },
  });
  indicators.sort((a, b) => a.zone.urutan_tahap - b.zone.urutan_tahap || a.zone.id_zone - b.zone.id_zone || a.id_indicator - b.id_indicator);
  if (!indicators.length) return { error: "Tidak ada indikator audit aktif." };

  const selectedReportIds = selectedIds(formData, "reportIds");
  if (selectedReportIds.length) {
    const validReports = await prisma.publicReport.count({
      where: {
        id_report: { in: selectedReportIds },
        id_institution: audit.id_institution,
        OR: [{ id_audit: null }, { id_audit: auditId }],
        status_laporan: { in: ["menunggu", "ditinjau", "terjadwal"] },
      },
    });
    if (validReports !== selectedReportIds.length) return { error: "Salah satu laporan tidak tersedia untuk ditautkan ke audit ini." };
  }

  const existingByIndicator = new Map(audit.responses.map((response) => [response.id_indicator, response]));
  const values: { id: number; zoneId: number; weight: number; status: ResponseValue; selected: boolean; note: string; photo: File | null }[] = [];
  const savedUploads: string[] = [];

  for (const indicator of indicators) {
    const rawStatus = String(formData.get(`response_${indicator.id_indicator}`) ?? "");
    const existing = existingByIndicator.get(indicator.id_indicator);
    if (rawStatus && !(responseValues as readonly string[]).includes(rawStatus)) {
      return { fieldErrors: { [`response_${indicator.id_indicator}`]: "Status checklist tidak valid." } };
    }
    const status = (rawStatus || existing?.status_nilai || "na") as ResponseValue;
    const note = String(formData.get(`note_${indicator.id_indicator}`) ?? "").trim();
    if (note.length > 2500) return { fieldErrors: { [`note_${indicator.id_indicator}`]: "Catatan maksimal 2500 karakter." } };
    const rawPhoto = formData.get(`photo_${indicator.id_indicator}`);
    const photo = rawPhoto instanceof File && rawPhoto.size > 0 ? rawPhoto : null;
    if (photo && photo.size > MAX_EVIDENCE_IMAGE_BYTES) return { fieldErrors: { [`photo_${indicator.id_indicator}`]: "Foto maksimal 5 MB." } };
    values.push({
      id: indicator.id_indicator,
      zoneId: indicator.id_zone,
      weight: Number(indicator.bobot_indikator),
      status,
      selected: !!rawStatus || !!existing,
      note,
      photo,
    });
  }

  const intent = String(formData.get("intent") ?? "draft");
  if (intent === "publish" && values.some((value) => !value.selected)) {
    return { error: "Pilih status untuk setiap indikator, termasuk Tidak berlaku jika memang tidak relevan, sebelum publikasi." };
  }

  const uploadedPaths = new Map<number, string>();
  try {
    for (const value of values) {
      if (!value.photo) continue;
      const upload = await saveEvidenceImage(value.photo, "audits");
      uploadedPaths.set(value.id, upload.publicPath);
      savedUploads.push(upload.absolutePath);
    }
  } catch (error) {
    await Promise.all(savedUploads.map((file) => rm(file, { force: true })));
    if (error instanceof EvidenceUploadError) return { error: error.message };
    return { error: "Foto bukti audit gagal disimpan." };
  }

  const responseInputs = values.map((value) => {
    return {
      value,
      catatan: value.note || null,
      photoPath: uploadedPaths.get(value.id) ?? existingByIndicator.get(value.id)?.foto_bukti_url ?? null,
      score: ITEM_SCORE[value.status] ?? 0,
      shouldPersist: value.selected || !!value.note || !!value.photo,
    };
  });
  const zones = await prisma.auditZone.findMany({ select: { id_zone: true, bobot_zona: true } });
  const scoreItems: ScoredItem[] = responseInputs.map(({ value }) => ({ zoneId: value.zoneId, bobot: value.weight, status: value.status }));
  const score = totalScore(scoreItems, zones.map((zone) => ({ zoneId: zone.id_zone, bobot: Number(zone.bobot_zona) })));
  const published = intent === "publish";
  if (published && !scoreItems.some((item) => item.status !== "na")) {
    await Promise.all(savedUploads.map((file) => rm(file, { force: true })));
    return { error: "Isi setidaknya satu indikator yang dapat dinilai sebelum mempublikasikan audit." };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const changed = await tx.audit.updateMany({
        where: { id_audit: auditId, id_auditor: user.id, status_audit: "draft" },
        data: {
          area_cakupan: parsed.data.area,
          periode_audit: parsed.data.period,
          rekomendasi: recommendation,
          skor_total: score,
          ...(published ? { status_audit: "published", published_at: new Date() } : {}),
        },
      });
      if (!changed.count) throw new Error("Audit sudah berubah status dan tidak dapat disimpan.");

      for (const { value, catatan, photoPath, score: itemScore, shouldPersist } of responseInputs) {
        if (!shouldPersist) continue;
        await tx.auditResponse.upsert({
          where: { id_audit_id_indicator: { id_audit: auditId, id_indicator: value.id } },
          create: {
            id_audit: auditId,
            id_indicator: value.id,
            status_nilai: value.status,
            skor_item: itemScore,
            catatan_temuan: catatan,
            foto_bukti_url: photoPath,
          },
          update: {
            status_nilai: value.status,
            skor_item: itemScore,
            catatan_temuan: catatan,
            foto_bukti_url: photoPath,
          },
        });
      }

      await tx.publicReport.updateMany({
        where: { id_audit: auditId, ...(selectedReportIds.length ? { id_report: { notIn: selectedReportIds } } : {}) },
        data: { id_audit: null },
      });
      if (selectedReportIds.length) {
        await tx.publicReport.updateMany({ where: { id_report: { in: selectedReportIds }, id_institution: audit.id_institution }, data: { id_audit: auditId } });
      }

      if (published) {
        await tx.institution.update({
          where: { id_institution: audit.id_institution },
          data: { skor_terakhir: score, status_kepatuhan: complianceFor(score), updated_at: new Date() },
        });
        await tx.publicReport.updateMany({ where: { id_audit: auditId }, data: { status_laporan: "selesai" } });
      }
    });
  } catch {
    await Promise.all(savedUploads.map((file) => rm(file, { force: true })));
    return { error: "Audit gagal disimpan. Periksa kembali data dan coba lagi." };
  }

  revalidatePath("/dashboard/auditor");
  revalidatePath(callback);
  if (published) {
    revalidatePath("/");
    revalidatePath(`/institutions/${audit.id_institution}`);
    redirect(callback);
  }
  return { success: `Draft audit tersimpan. Skor sementara ${score.toFixed(2)} (${COMPLIANCE_LABEL[complianceFor(score)]}).` };
}
