-- CreateTable
CREATE TABLE "Laporan" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "penggunaId" TEXT,
    "fasilitasId" TEXT,
    "jenis" TEXT NOT NULL,
    "kategori" TEXT,
    "uraian" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'menunggu',
    "ditinjauOlehId" TEXT,
    "ditinjauPada" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Laporan_penggunaId_fkey" FOREIGN KEY ("penggunaId") REFERENCES "Pengguna" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Laporan_fasilitasId_fkey" FOREIGN KEY ("fasilitasId") REFERENCES "Fasilitas" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Laporan_ditinjauOlehId_fkey" FOREIGN KEY ("ditinjauOlehId") REFERENCES "Pengguna" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "Laporan_status_createdAt_idx" ON "Laporan"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Laporan_fasilitasId_status_idx" ON "Laporan"("fasilitasId", "status");
