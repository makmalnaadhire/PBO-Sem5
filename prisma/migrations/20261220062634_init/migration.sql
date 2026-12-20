-- CreateTable
CREATE TABLE "Fasilitas" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "urutan" INTEGER NOT NULL DEFAULT 0,
    "nama" TEXT NOT NULL,
    "jenis" TEXT NOT NULL,
    "kecamatan" TEXT NOT NULL,
    "lat" REAL NOT NULL,
    "lng" REAL NOT NULL,
    "ringkasan" TEXT NOT NULL,
    "statusContoh" TEXT,
    "skorContoh" INTEGER,
    "tanggalAuditContoh" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ButirTemplate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kode" TEXT NOT NULL,
    "kategori" TEXT NOT NULL,
    "urutan" INTEGER NOT NULL,
    "teks" TEXT NOT NULL,
    "kritis" BOOLEAN NOT NULL DEFAULT false,
    "satuan" TEXT,
    "operator" TEXT,
    "batas" REAL,
    "syaratTeks" TEXT
);

-- CreateTable
CREATE TABLE "Audit" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "fasilitasId" TEXT NOT NULL,
    "auditor" TEXT NOT NULL,
    "tanggal" DATETIME NOT NULL,
    "status" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Audit_fasilitasId_fkey" FOREIGN KEY ("fasilitasId") REFERENCES "Fasilitas" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "HasilButir" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "auditId" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "hasil" TEXT,
    "nilai" REAL,
    "catatan" TEXT,
    CONSTRAINT "HasilButir_auditId_fkey" FOREIGN KEY ("auditId") REFERENCES "Audit" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "HasilButir_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "ButirTemplate" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "ButirTemplate_kode_key" ON "ButirTemplate"("kode");

-- CreateIndex
CREATE INDEX "Audit_fasilitasId_status_tanggal_idx" ON "Audit"("fasilitasId", "status", "tanggal");

-- CreateIndex
CREATE UNIQUE INDEX "HasilButir_auditId_templateId_key" ON "HasilButir"("auditId", "templateId");
