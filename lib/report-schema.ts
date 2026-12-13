import { z } from "zod";

export const MAX_REPORT_PHOTO_BYTES = 5 * 1024 * 1024;
export const REPORT_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export const reportSchema = z.object({
  institutionId: z.string().regex(/^\d+$/, "Institusi tidak valid"),
  zoneId: z.string().regex(/^\d+$/, "Pilih zona audit"),
  judul: z.string().trim().min(5, "Judul minimal 5 karakter").max(200, "Judul maksimal 200 karakter"),
  lokasi: z.string().trim().min(2, "Detail lokasi wajib diisi").max(150, "Detail lokasi maksimal 150 karakter"),
  deskripsi: z.string().trim().min(10, "Deskripsi minimal 10 karakter").max(3000, "Deskripsi maksimal 3000 karakter"),
  foto: z.file()
    .min(1, "Foto bukti wajib diunggah")
    .max(MAX_REPORT_PHOTO_BYTES, "Ukuran foto maksimal 5 MB")
    .mime([...REPORT_PHOTO_TYPES], "Format foto harus JPG, PNG, atau WebP"),
});

export type ReportFormFields = {
  institutionId: string;
  zoneId: string;
  judul: string;
  lokasi: string;
  deskripsi: string;
  foto: File;
};
