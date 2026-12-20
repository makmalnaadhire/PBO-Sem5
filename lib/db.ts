import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaClient } from "@/generated/prisma/client";

// Satu PrismaClient per proses. Di dev, hot reload memuat ulang modul ini;
// instance disimpan di globalThis supaya tidak membuat klien baru tiap reload.
const globalUntukPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function buatKlien() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL belum diatur. Salin .env.example ke .env.");
  return new PrismaClient({ adapter: new PrismaLibSql({ url }) });
}

export const db = globalUntukPrisma.prisma ?? buatKlien();

if (process.env.NODE_ENV !== "production") globalUntukPrisma.prisma = db;
