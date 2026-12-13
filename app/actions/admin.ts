"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { MAX_ZONE_STAGE, MIN_ZONE_STAGE } from "@/lib/labels";

export type AdminActionState = { error?: string; success?: string; fieldErrors?: Record<string, string> };

function flatten(issues: { path: PropertyKey[]; message: string }[]) {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}

function safeId(value: FormDataEntryValue | null) {
  const parsed = z.coerce.number().int().positive().safeParse(value);
  return parsed.success ? parsed.data : null;
}

const buildingSchema = z.object({
  id: z.string().regex(/^\d+$/).optional().or(z.literal("")),
  name: z.string().trim().min(2, "Nama gedung minimal 2 karakter").max(150, "Nama gedung maksimal 150 karakter"),
  type: z.enum(["sekolah", "kampus", "pelatihan", "layanan_publik"], "Jenis gedung tidak valid"),
  location: z.string().trim().min(2, "Wilayah/lantai minimal 2 karakter").max(150, "Wilayah/lantai maksimal 150 karakter"),
  address: z.string().trim().min(5, "Alamat minimal 5 karakter").max(2000, "Alamat maksimal 2000 karakter"),
});

export async function saveCampusBuilding(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const parsed = buildingSchema.safeParse({
    id: String(formData.get("id") ?? ""),
    name: formData.get("name"),
    type: formData.get("type"),
    location: formData.get("location"),
    address: formData.get("address"),
  });
  if (!parsed.success) return { fieldErrors: flatten(parsed.error.issues) };
  const user = await requireRole(["super_admin"], "/dashboard/admin");
  const { id, name, type, location, address } = parsed.data;
  if (id) {
    const result = await prisma.institution.updateMany({
      where: { id_institution: Number(id) },
      data: { nama_institusi: name, jenis_institusi: type, lokasi_wilayah: location, alamat_lengkap: address },
    });
    if (!result.count) return { error: "Gedung kampus tidak ditemukan." };
  } else {
    await prisma.institution.create({
      data: { id_admin: user.id, nama_institusi: name, jenis_institusi: type, lokasi_wilayah: location, alamat_lengkap: address },
    });
  }
  revalidatePath("/dashboard/admin");
  revalidatePath("/");
  return { success: "Data gedung kampus berhasil disimpan." };
}

export async function setCampusBuildingActive(formData: FormData): Promise<AdminActionState> {
  await requireRole(["super_admin"], "/dashboard/admin");
  const id = safeId(formData.get("id"));
  const active = formData.get("active") === "true";
  if (!id) return { error: "ID gedung tidak valid." };
  const result = await prisma.institution.updateMany({ where: { id_institution: id }, data: { status_aktif: active } });
  if (!result.count) return { error: "Gedung kampus tidak ditemukan." };
  revalidatePath("/dashboard/admin");
  revalidatePath("/");
  revalidatePath(`/institutions/${id}`);
  return { success: active ? "Gedung kampus diaktifkan." : "Gedung kampus dinonaktifkan." };
}

export async function deleteCampusBuilding(formData: FormData): Promise<AdminActionState> {
  await requireRole(["super_admin"], "/dashboard/admin");
  const id = safeId(formData.get("id"));
  if (!id) return { error: "ID gedung tidak valid." };
  const [audits, reports, saved] = await Promise.all([
    prisma.audit.count({ where: { id_institution: id } }),
    prisma.publicReport.count({ where: { id_institution: id } }),
    prisma.savedInstitution.count({ where: { id_institution: id } }),
  ]);
  if (audits || reports || saved) return { error: "Gedung tidak dapat dihapus karena sudah memiliki audit, laporan, atau simpanan. Nonaktifkan gedung untuk menyembunyikannya dari direktori." };
  try {
    await prisma.institution.delete({ where: { id_institution: id } });
  } catch {
    return { error: "Gedung tidak dapat dihapus karena sedang digunakan oleh data lain." };
  }
  revalidatePath("/dashboard/admin");
  revalidatePath("/");
  return { success: "Gedung kampus berhasil dihapus." };
}

const zoneRowSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().trim().min(2, "Nama zona minimal 2 karakter").max(100, "Nama zona maksimal 100 karakter"),
  description: z.string().trim().max(2000, "Deskripsi maksimal 2000 karakter"),
  weight: z.number("Bobot harus lebih dari 0").positive("Bobot harus lebih dari 0").max(100, "Bobot maksimal 100"),
  stage: z.number().int().min(MIN_ZONE_STAGE, "Tahap zona harus 2–4").max(MAX_ZONE_STAGE, "Tahap zona harus 2–4"),
});

export async function saveAuditZones(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  await requireRole(["super_admin"], "/dashboard/admin?tab=checklist");
  const current = await prisma.auditZone.findMany({ orderBy: { id_zone: "asc" } });
  const ids = formData.getAll("zoneId").map(Number);
  if (ids.length !== current.length || new Set(ids).size !== ids.length || current.some((zone) => !ids.includes(zone.id_zone))) {
    return { error: "Daftar zona berubah. Muat ulang halaman dan coba lagi." };
  }
  const deleted = new Set(formData.getAll("deleteZoneId").map(Number));
  const rows = current.filter((zone) => !deleted.has(zone.id_zone)).map((zone) => ({
    id: zone.id_zone,
    name: String(formData.get(`zoneName-${zone.id_zone}`) ?? ""),
    description: String(formData.get(`zoneDescription-${zone.id_zone}`) ?? ""),
    weight: Number(formData.get(`zoneWeight-${zone.id_zone}`)),
    stage: Number(formData.get(`zoneStage-${zone.id_zone}`)),
  }));
  const newName = String(formData.get("newZoneName") ?? "").trim();
  let newRow: { name: string; description: string; weight: number; stage: number } | null = null;
  if (newName) {
    newRow = {
      name: newName,
      description: String(formData.get("newZoneDescription") ?? "").trim(),
      weight: Number(formData.get("newZoneWeight")),
      stage: Number(formData.get("newZoneStage")),
    };
  }
  const parsedRows = z.array(zoneRowSchema).safeParse(rows);
  const parsedNew = newRow ? z.object({ name: z.string().min(2).max(100), description: z.string().max(2000), weight: z.number().positive().max(100), stage: z.number().int().min(MIN_ZONE_STAGE, "Tahap zona harus 2–4").max(MAX_ZONE_STAGE, "Tahap zona harus 2–4") }).safeParse(newRow) : null;
  if (!parsedRows.success) return { fieldErrors: flatten(parsedRows.error.issues) };
  if (parsedNew && !parsedNew.success) return { error: "Isi seluruh data zona baru dengan bobot dan tahap yang valid." };
  const weightTotal = parsedRows.data.reduce((total, zone) => total + zone.weight, 0) + (parsedNew?.success ? parsedNew.data.weight : 0);
  if (Math.abs(weightTotal - 100) > 0.01) return { error: `Total bobot semua zona harus 100%. Total saat ini ${weightTotal.toFixed(2)}%.` };

  if (deleted.size) {
    const [indicatorCount, reportCount] = await Promise.all([
      prisma.checklistIndicator.count({ where: { id_zone: { in: [...deleted] } } }),
      prisma.publicReport.count({ where: { id_zone: { in: [...deleted] } } }),
    ]);
    if (indicatorCount || reportCount) return { error: "Zona yang sudah dipakai indikator atau laporan tidak dapat dihapus." };
  }
  try {
    await prisma.$transaction(async (tx) => {
      for (const zone of parsedRows.data) {
        await tx.auditZone.update({
          where: { id_zone: zone.id },
          data: { nama_zona: zone.name, deskripsi: zone.description || null, bobot_zona: zone.weight, urutan_tahap: zone.stage },
        });
      }
      if (deleted.size) await tx.auditZone.deleteMany({ where: { id_zone: { in: [...deleted] } } });
      if (parsedNew?.success) await tx.auditZone.create({
        data: { nama_zona: parsedNew.data.name, deskripsi: parsedNew.data.description || null, bobot_zona: parsedNew.data.weight, urutan_tahap: parsedNew.data.stage },
      });
    });
  } catch {
    return { error: "Perubahan zona gagal disimpan." };
  }
  revalidatePath("/dashboard/admin");
  revalidatePath("/dashboard/auditor");
  revalidatePath("/");
  return { success: "Zona dan bobot audit berhasil diperbarui." };
}

const indicatorSchema = z.object({
  id: z.string().regex(/^\d+$/).optional().or(z.literal("")),
  zoneId: z.coerce.number("Pilih zona yang valid").int("Pilih zona yang valid").positive("Pilih zona yang valid"),
  name: z.string().trim().min(2, "Nama indikator minimal 2 karakter").max(150, "Nama indikator maksimal 150 karakter"),
  description: z.string().trim().max(2000, "Deskripsi maksimal 2000 karakter"),
  weight: z.coerce.number("Bobot harus lebih dari 0").positive("Bobot harus lebih dari 0").max(100, "Bobot maksimal 100"),
  active: z.boolean(),
});

export async function saveChecklistIndicator(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const parsed = indicatorSchema.safeParse({
    id: String(formData.get("id") ?? ""),
    zoneId: formData.get("zoneId"),
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    weight: formData.get("weight"),
    active: formData.get("active") === "on",
  });
  if (!parsed.success) return { fieldErrors: flatten(parsed.error.issues) };
  await requireRole(["super_admin"], "/dashboard/admin?tab=checklist");
  const zone = await prisma.auditZone.findUnique({ where: { id_zone: parsed.data.zoneId }, select: { id_zone: true } });
  if (!zone) return { error: "Zona audit tidak ditemukan." };
  const { id, zoneId, name, description, weight, active } = parsed.data;
  if (id) {
    const result = await prisma.checklistIndicator.updateMany({
      where: { id_indicator: Number(id) },
      data: { id_zone: zoneId, nama_indikator: name, deskripsi: description || null, bobot_indikator: weight, status_aktif: active },
    });
    if (!result.count) return { error: "Indikator tidak ditemukan." };
  } else {
    await prisma.checklistIndicator.create({ data: { id_zone: zoneId, nama_indikator: name, deskripsi: description || null, bobot_indikator: weight, status_aktif: active } });
  }
  revalidatePath("/dashboard/admin");
  revalidatePath("/dashboard/auditor");
  return { success: "Indikator checklist berhasil disimpan." };
}

export async function deleteChecklistIndicator(formData: FormData): Promise<AdminActionState> {
  await requireRole(["super_admin"], "/dashboard/admin?tab=checklist");
  const id = safeId(formData.get("id"));
  if (!id) return { error: "ID indikator tidak valid." };
  const responses = await prisma.auditResponse.count({ where: { id_indicator: id } });
  if (responses) return { error: "Indikator tidak dapat dihapus karena sudah digunakan dalam audit. Nonaktifkan indikator untuk menghentikan pemakaian baru." };
  try {
    await prisma.checklistIndicator.delete({ where: { id_indicator: id } });
  } catch {
    return { error: "Indikator tidak dapat dihapus." };
  }
  revalidatePath("/dashboard/admin");
  revalidatePath("/dashboard/auditor");
  return { success: "Indikator berhasil dihapus." };
}

export async function changeAuditorStatus(formData: FormData): Promise<AdminActionState> {
  await requireRole(["super_admin"], "/dashboard/admin?tab=auditors");
  const id = safeId(formData.get("id"));
  const status = formData.get("status");
  if (!id || (status !== "active" && status !== "rejected")) return { error: "Permintaan status auditor tidak valid." };
  const result = await prisma.user.updateMany({
    where: { id_user: id, role: "auditor", status_akun: "pending" },
    data: { status_akun: status },
  });
  if (!result.count) return { error: "Akun auditor tidak ditemukan atau statusnya sudah berubah." };
  revalidatePath("/dashboard/admin");
  return { success: status === "active" ? "Akun auditor disetujui." : "Akun auditor ditolak." };
}

export async function moderatePublicReport(formData: FormData): Promise<AdminActionState> {
  await requireRole(["super_admin"], "/dashboard/admin?tab=reports");
  const id = safeId(formData.get("id"));
  const intent = formData.get("intent");
  if (!id || (intent !== "archive" && intent !== "restore")) return { error: "Permintaan moderasi tidak valid." };
  const result = await prisma.publicReport.updateMany({
    where: { id_report: id },
    data: intent === "archive" ? { status_laporan: "arsip", id_audit: null } : { status_laporan: "menunggu", alasan_tolak: null, id_audit: null },
  });
  if (!result.count) return { error: "Laporan tidak ditemukan." };
  revalidatePath("/dashboard/admin");
  revalidatePath("/dashboard/auditor");
  revalidatePath("/my-reports");
  return { success: intent === "archive" ? "Laporan diarsipkan." : "Laporan dipulihkan ke status menunggu." };
}
