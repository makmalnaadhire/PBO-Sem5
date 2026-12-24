-- CreateEnum
CREATE TYPE "export_format" AS ENUM ('pdf', 'csv');

-- AlterTable
ALTER TABLE "weights" ADD COLUMN     "stage" SMALLINT NOT NULL DEFAULT 1;

-- CreateTable
CREATE TABLE "report_media" (
    "id" UUID NOT NULL,
    "report_id" UUID NOT NULL,
    "storage_key" VARCHAR(500) NOT NULL,
    "original_name" VARCHAR(255) NOT NULL,
    "mime_type" VARCHAR(100) NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_upvotes" (
    "user_id" UUID NOT NULL,
    "report_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_upvotes_pkey" PRIMARY KEY ("user_id","report_id")
);

-- CreateTable
CREATE TABLE "bookmarks" (
    "user_id" UUID NOT NULL,
    "institution_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bookmarks_pkey" PRIMARY KEY ("user_id","institution_id")
);

-- CreateTable
CREATE TABLE "audits" (
    "id" UUID NOT NULL,
    "report_id" UUID NOT NULL,
    "institution_id" UUID NOT NULL,
    "lead_auditor_id" UUID NOT NULL,
    "monitor_auditor_id" UUID,
    "monitor_required" BOOLEAN NOT NULL DEFAULT false,
    "template_version_id" UUID NOT NULL,
    "started_at" TIMESTAMPTZ(6),
    "completed_at" TIMESTAMPTZ(6),
    "monitor_approved_at" TIMESTAMPTZ(6),
    "revision_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "audits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_stage_results" (
    "id" UUID NOT NULL,
    "audit_id" UUID NOT NULL,
    "stage" SMALLINT NOT NULL,
    "completed_at" TIMESTAMPTZ(6),
    "completed_by" UUID,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "audit_stage_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_checklist_entries" (
    "id" UUID NOT NULL,
    "audit_id" UUID NOT NULL,
    "indicator_id" UUID NOT NULL,
    "stage" SMALLINT NOT NULL,
    "value_numeric" DECIMAL(6,2),
    "finding" TEXT,
    "updated_by" UUID,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "audit_checklist_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "monitor_notes" (
    "id" UUID NOT NULL,
    "audit_id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "note" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monitor_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "score_snapshots" (
    "id" UUID NOT NULL,
    "institution_id" UUID NOT NULL,
    "audit_id" UUID NOT NULL,
    "template_version_id" UUID NOT NULL,
    "total_score" DECIMAL(6,2) NOT NULL,
    "published_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "score_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "score_snapshot_items" (
    "id" UUID NOT NULL,
    "snapshot_id" UUID NOT NULL,
    "zone_id" UUID NOT NULL,
    "indicator_id" UUID NOT NULL,
    "zone_name" VARCHAR(150) NOT NULL,
    "indicator_name" VARCHAR(200) NOT NULL,
    "zone_sort_order" INTEGER NOT NULL,
    "indicator_sort_order" INTEGER NOT NULL,
    "weight" DECIMAL(12,4) NOT NULL,
    "score" DECIMAL(6,2) NOT NULL,
    "finding" TEXT,

    CONSTRAINT "score_snapshot_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "export_logs" (
    "id" UUID NOT NULL,
    "audit_id" UUID NOT NULL,
    "snapshot_id" UUID NOT NULL,
    "actor_id" UUID NOT NULL,
    "format" "export_format" NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "export_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "report_media_storage_key_key" ON "report_media"("storage_key");

-- CreateIndex
CREATE INDEX "report_media_report_id_idx" ON "report_media"("report_id");

-- CreateIndex
CREATE INDEX "report_upvotes_report_id_idx" ON "report_upvotes"("report_id");

-- CreateIndex
CREATE INDEX "bookmarks_institution_id_idx" ON "bookmarks"("institution_id");

-- CreateIndex
CREATE UNIQUE INDEX "audits_report_id_key" ON "audits"("report_id");

-- CreateIndex
CREATE INDEX "audits_lead_auditor_id_idx" ON "audits"("lead_auditor_id");

-- CreateIndex
CREATE INDEX "audits_monitor_auditor_id_idx" ON "audits"("monitor_auditor_id");

-- CreateIndex
CREATE INDEX "audits_institution_id_idx" ON "audits"("institution_id");

-- CreateIndex
CREATE INDEX "audit_stage_results_completed_by_idx" ON "audit_stage_results"("completed_by");

-- CreateIndex
CREATE UNIQUE INDEX "audit_stage_results_audit_id_stage_key" ON "audit_stage_results"("audit_id", "stage");

-- CreateIndex
CREATE INDEX "audit_checklist_entries_indicator_id_idx" ON "audit_checklist_entries"("indicator_id");

-- CreateIndex
CREATE INDEX "audit_checklist_entries_updated_by_idx" ON "audit_checklist_entries"("updated_by");

-- CreateIndex
CREATE UNIQUE INDEX "audit_checklist_entries_audit_id_indicator_id_key" ON "audit_checklist_entries"("audit_id", "indicator_id");

-- CreateIndex
CREATE INDEX "monitor_notes_audit_id_created_at_idx" ON "monitor_notes"("audit_id", "created_at");

-- CreateIndex
CREATE INDEX "monitor_notes_author_id_idx" ON "monitor_notes"("author_id");

-- CreateIndex
CREATE UNIQUE INDEX "score_snapshots_audit_id_key" ON "score_snapshots"("audit_id");

-- CreateIndex
CREATE INDEX "score_snapshots_institution_id_published_at_idx" ON "score_snapshots"("institution_id", "published_at");

-- CreateIndex
CREATE INDEX "score_snapshot_items_zone_id_idx" ON "score_snapshot_items"("zone_id");

-- CreateIndex
CREATE INDEX "score_snapshot_items_indicator_id_idx" ON "score_snapshot_items"("indicator_id");

-- CreateIndex
CREATE UNIQUE INDEX "score_snapshot_items_snapshot_id_indicator_id_key" ON "score_snapshot_items"("snapshot_id", "indicator_id");

-- CreateIndex
CREATE INDEX "export_logs_audit_id_created_at_idx" ON "export_logs"("audit_id", "created_at");

-- CreateIndex
CREATE INDEX "export_logs_actor_id_idx" ON "export_logs"("actor_id");

-- AddForeignKey
ALTER TABLE "report_media" ADD CONSTRAINT "report_media_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_upvotes" ADD CONSTRAINT "report_upvotes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_upvotes" ADD CONSTRAINT "report_upvotes_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "institutions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audits" ADD CONSTRAINT "audits_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audits" ADD CONSTRAINT "audits_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "institutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audits" ADD CONSTRAINT "audits_lead_auditor_id_fkey" FOREIGN KEY ("lead_auditor_id") REFERENCES "auditor_profiles"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audits" ADD CONSTRAINT "audits_monitor_auditor_id_fkey" FOREIGN KEY ("monitor_auditor_id") REFERENCES "auditor_profiles"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audits" ADD CONSTRAINT "audits_template_version_id_fkey" FOREIGN KEY ("template_version_id") REFERENCES "checklist_template_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_stage_results" ADD CONSTRAINT "audit_stage_results_audit_id_fkey" FOREIGN KEY ("audit_id") REFERENCES "audits"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_stage_results" ADD CONSTRAINT "audit_stage_results_completed_by_fkey" FOREIGN KEY ("completed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_checklist_entries" ADD CONSTRAINT "audit_checklist_entries_audit_id_fkey" FOREIGN KEY ("audit_id") REFERENCES "audits"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_checklist_entries" ADD CONSTRAINT "audit_checklist_entries_indicator_id_fkey" FOREIGN KEY ("indicator_id") REFERENCES "indicators"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_checklist_entries" ADD CONSTRAINT "audit_checklist_entries_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "monitor_notes" ADD CONSTRAINT "monitor_notes_audit_id_fkey" FOREIGN KEY ("audit_id") REFERENCES "audits"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "monitor_notes" ADD CONSTRAINT "monitor_notes_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "score_snapshots" ADD CONSTRAINT "score_snapshots_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "institutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "score_snapshots" ADD CONSTRAINT "score_snapshots_audit_id_fkey" FOREIGN KEY ("audit_id") REFERENCES "audits"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "score_snapshots" ADD CONSTRAINT "score_snapshots_template_version_id_fkey" FOREIGN KEY ("template_version_id") REFERENCES "checklist_template_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "score_snapshot_items" ADD CONSTRAINT "score_snapshot_items_snapshot_id_fkey" FOREIGN KEY ("snapshot_id") REFERENCES "score_snapshots"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "score_snapshot_items" ADD CONSTRAINT "score_snapshot_items_zone_id_fkey" FOREIGN KEY ("zone_id") REFERENCES "zones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "score_snapshot_items" ADD CONSTRAINT "score_snapshot_items_indicator_id_fkey" FOREIGN KEY ("indicator_id") REFERENCES "indicators"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "export_logs" ADD CONSTRAINT "export_logs_audit_id_fkey" FOREIGN KEY ("audit_id") REFERENCES "audits"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "export_logs" ADD CONSTRAINT "export_logs_snapshot_id_fkey" FOREIGN KEY ("snapshot_id") REFERENCES "score_snapshots"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "export_logs" ADD CONSTRAINT "export_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Custom constraints
ALTER TABLE "weights" ADD CONSTRAINT "weights_stage_range" CHECK ("stage" BETWEEN 1 AND 4);
ALTER TABLE "audits" ADD CONSTRAINT "audits_monitor_not_lead" CHECK ("monitor_auditor_id" IS NULL OR "monitor_auditor_id" <> "lead_auditor_id");
ALTER TABLE "audits" ADD CONSTRAINT "audits_monitor_required_pair" CHECK (("monitor_required" AND "monitor_auditor_id" IS NOT NULL) OR (NOT "monitor_required" AND "monitor_auditor_id" IS NULL));
ALTER TABLE "audits" ADD CONSTRAINT "audits_revision_count_non_negative" CHECK ("revision_count" >= 0);
ALTER TABLE "audit_stage_results" ADD CONSTRAINT "audit_stage_results_stage_range" CHECK ("stage" BETWEEN 1 AND 4);
ALTER TABLE "audit_checklist_entries" ADD CONSTRAINT "audit_checklist_entries_stage_range" CHECK ("stage" BETWEEN 1 AND 4);
ALTER TABLE "audit_checklist_entries" ADD CONSTRAINT "audit_checklist_entries_value_range" CHECK ("value_numeric" IS NULL OR ("value_numeric" >= 0 AND "value_numeric" <= 100));
ALTER TABLE "score_snapshots" ADD CONSTRAINT "score_snapshots_total_range" CHECK ("total_score" >= 0 AND "total_score" <= 100);
ALTER TABLE "score_snapshot_items" ADD CONSTRAINT "score_snapshot_items_score_range" CHECK ("score" >= 0 AND "score" <= 100);
ALTER TABLE "score_snapshot_items" ADD CONSTRAINT "score_snapshot_items_weight_non_negative" CHECK ("weight" >= 0);
ALTER TABLE "report_media" ADD CONSTRAINT "report_media_size_positive" CHECK ("size_bytes" > 0);
ALTER TABLE "monitor_notes" ADD CONSTRAINT "monitor_notes_note_not_blank" CHECK (btrim("note") <> '');
