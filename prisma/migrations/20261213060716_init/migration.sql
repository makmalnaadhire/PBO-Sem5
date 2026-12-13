-- CreateTable
CREATE TABLE "users" (
    "id_user" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nama" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'public_user',
    "kredensial_url" TEXT,
    "status_akun" TEXT NOT NULL DEFAULT 'active',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "institutions" (
    "id_institution" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "id_admin" INTEGER NOT NULL,
    "nama_institusi" TEXT NOT NULL,
    "jenis_institusi" TEXT NOT NULL,
    "lokasi_wilayah" TEXT NOT NULL,
    "alamat_lengkap" TEXT NOT NULL,
    "skor_terakhir" DECIMAL NOT NULL DEFAULT 0,
    "status_kepatuhan" TEXT NOT NULL DEFAULT 'perlu_perbaikan',
    "status_aktif" BOOLEAN NOT NULL DEFAULT true,
    "updated_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "institutions_id_admin_fkey" FOREIGN KEY ("id_admin") REFERENCES "users" ("id_user") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "saved_institutions" (
    "id_saved" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "id_user" INTEGER NOT NULL,
    "id_institution" INTEGER NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "saved_institutions_id_user_fkey" FOREIGN KEY ("id_user") REFERENCES "users" ("id_user") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "saved_institutions_id_institution_fkey" FOREIGN KEY ("id_institution") REFERENCES "institutions" ("id_institution") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "audit_zones" (
    "id_zone" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nama_zona" TEXT NOT NULL,
    "deskripsi" TEXT,
    "bobot_zona" DECIMAL NOT NULL,
    "urutan_tahap" INTEGER NOT NULL
);

-- CreateTable
CREATE TABLE "checklist_indicators" (
    "id_indicator" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "id_zone" INTEGER NOT NULL,
    "nama_indikator" TEXT NOT NULL,
    "deskripsi" TEXT,
    "bobot_indikator" DECIMAL NOT NULL,
    "status_aktif" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "checklist_indicators_id_zone_fkey" FOREIGN KEY ("id_zone") REFERENCES "audit_zones" ("id_zone") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "audits" (
    "id_audit" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "id_institution" INTEGER NOT NULL,
    "id_auditor" INTEGER NOT NULL,
    "area_cakupan" TEXT NOT NULL,
    "periode_audit" TEXT NOT NULL,
    "skor_total" DECIMAL NOT NULL DEFAULT 0,
    "status_audit" TEXT NOT NULL DEFAULT 'draft',
    "rekomendasi" TEXT,
    "published_at" DATETIME,
    CONSTRAINT "audits_id_institution_fkey" FOREIGN KEY ("id_institution") REFERENCES "institutions" ("id_institution") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "audits_id_auditor_fkey" FOREIGN KEY ("id_auditor") REFERENCES "users" ("id_user") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "audit_responses" (
    "id_response" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "id_audit" INTEGER NOT NULL,
    "id_indicator" INTEGER NOT NULL,
    "status_nilai" TEXT NOT NULL,
    "skor_item" DECIMAL NOT NULL,
    "foto_bukti_url" TEXT,
    "catatan_temuan" TEXT,
    CONSTRAINT "audit_responses_id_audit_fkey" FOREIGN KEY ("id_audit") REFERENCES "audits" ("id_audit") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "audit_responses_id_indicator_fkey" FOREIGN KEY ("id_indicator") REFERENCES "checklist_indicators" ("id_indicator") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "public_reports" (
    "id_report" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "id_user" INTEGER NOT NULL,
    "id_institution" INTEGER NOT NULL,
    "id_zone" INTEGER NOT NULL,
    "id_audit" INTEGER,
    "judul_kendala" TEXT NOT NULL,
    "detail_lokasi" TEXT NOT NULL,
    "deskripsi" TEXT NOT NULL,
    "foto_bukti_url" TEXT NOT NULL,
    "status_laporan" TEXT NOT NULL DEFAULT 'menunggu',
    "alasan_tolak" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "public_reports_id_user_fkey" FOREIGN KEY ("id_user") REFERENCES "users" ("id_user") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "public_reports_id_institution_fkey" FOREIGN KEY ("id_institution") REFERENCES "institutions" ("id_institution") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "public_reports_id_zone_fkey" FOREIGN KEY ("id_zone") REFERENCES "audit_zones" ("id_zone") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "public_reports_id_audit_fkey" FOREIGN KEY ("id_audit") REFERENCES "audits" ("id_audit") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "report_confirmations" (
    "id_confirmation" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "id_report" INTEGER NOT NULL,
    "id_user" INTEGER NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "report_confirmations_id_report_fkey" FOREIGN KEY ("id_report") REFERENCES "public_reports" ("id_report") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "report_confirmations_id_user_fkey" FOREIGN KEY ("id_user") REFERENCES "users" ("id_user") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "saved_institutions_id_user_id_institution_key" ON "saved_institutions"("id_user", "id_institution");

-- CreateIndex
CREATE UNIQUE INDEX "audit_responses_id_audit_id_indicator_key" ON "audit_responses"("id_audit", "id_indicator");

-- CreateIndex
CREATE UNIQUE INDEX "report_confirmations_id_report_id_user_key" ON "report_confirmations"("id_report", "id_user");
