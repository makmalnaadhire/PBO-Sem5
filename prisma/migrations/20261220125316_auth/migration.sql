-- CreateTable
CREATE TABLE "Pengguna" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "hashPassword" TEXT NOT NULL,
    "peran" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Sesi" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "hashToken" TEXT NOT NULL,
    "penggunaId" TEXT NOT NULL,
    "kedaluwarsa" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Sesi_penggunaId_fkey" FOREIGN KEY ("penggunaId") REFERENCES "Pengguna" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Audit" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "fasilitasId" TEXT NOT NULL,
    "auditor" TEXT NOT NULL,
    "penggunaId" TEXT,
    "tanggal" DATETIME NOT NULL,
    "status" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Audit_fasilitasId_fkey" FOREIGN KEY ("fasilitasId") REFERENCES "Fasilitas" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Audit_penggunaId_fkey" FOREIGN KEY ("penggunaId") REFERENCES "Pengguna" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Audit" ("auditor", "createdAt", "fasilitasId", "id", "status", "tanggal", "updatedAt") SELECT "auditor", "createdAt", "fasilitasId", "id", "status", "tanggal", "updatedAt" FROM "Audit";
DROP TABLE "Audit";
ALTER TABLE "new_Audit" RENAME TO "Audit";
CREATE INDEX "Audit_fasilitasId_status_tanggal_idx" ON "Audit"("fasilitasId", "status", "tanggal");
CREATE INDEX "Audit_penggunaId_idx" ON "Audit"("penggunaId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "Pengguna_email_key" ON "Pengguna"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Sesi_hashToken_key" ON "Sesi"("hashToken");

-- CreateIndex
CREATE INDEX "Sesi_penggunaId_idx" ON "Sesi"("penggunaId");


-- Paling banyak satu audit "draf" per fasilitas (index unik parsial).
-- Ditulis manual: skema Prisma belum bisa menyatakan index dengan WHERE.
CREATE UNIQUE INDEX "Audit_satu_draf_per_fasilitas" ON "Audit"("fasilitasId") WHERE "status" = 'draf';
