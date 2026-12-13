import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export const MAX_EVIDENCE_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

export class EvidenceUploadError extends Error {}

function extensionFor(bytes: Uint8Array): "jpg" | "png" | "webp" | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (bytes.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => bytes[i] === b)) return "png";
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  ) return "webp";
  return null;
}

export async function saveEvidenceImage(file: File, category: "reports" | "audits") {
  if (file.size === 0 || file.size > MAX_EVIDENCE_IMAGE_BYTES) {
    throw new EvidenceUploadError("Ukuran foto bukti harus lebih dari 0 dan maksimal 5 MB.");
  }
  if (!ALLOWED_MIME.has(file.type)) {
    throw new EvidenceUploadError("Format foto bukti harus JPG, PNG, atau WebP.");
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const extension = extensionFor(bytes);
  if (!extension) throw new EvidenceUploadError("Isi file bukan gambar JPG, PNG, atau WebP yang valid.");

  const directory = path.join(process.cwd(), "public", "uploads", category);
  const filename = `${randomUUID()}.${extension}`;
  const absolutePath = path.join(directory, filename);
  await mkdir(directory, { recursive: true });
  await writeFile(absolutePath, bytes, { flag: "wx" });
  return { absolutePath, publicPath: `/uploads/${category}/${filename}` };
}
