/**
 * Apakah galat berasal dari pelanggaran index unik: kode Prisma P2002,
 * atau pesan SQLite "UNIQUE constraint failed" dari adapter libsql.
 */
export function adalahPelanggaranUnik(e: unknown): boolean {
  if (typeof e !== "object" || e === null) return false;
  if ((e as { code?: unknown }).code === "P2002") return true;
  const pesan = (e as { message?: unknown }).message;
  const sebab = (e as { cause?: unknown }).cause;
  return (
    (typeof pesan === "string" && pesan.includes("UNIQUE constraint failed")) ||
    (sebab !== e && adalahPelanggaranUnik(sebab))
  );
}
