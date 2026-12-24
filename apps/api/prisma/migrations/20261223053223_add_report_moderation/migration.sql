-- CreateEnum
CREATE TYPE "report_status" AS ENUM ('submitted', 'assigned', 'in_review', 'in_audit', 'pending_monitor', 'revision_required', 'published', 'rejected', 'archived');

-- CreateEnum
CREATE TYPE "moderation_action" AS ENUM ('archive');

-- CreateTable
CREATE TABLE "reports" (
    "id" UUID NOT NULL,
    "institution_id" UUID NOT NULL,
    "reporter_id" UUID NOT NULL,
    "description" TEXT NOT NULL,
    "location_detail" TEXT NOT NULL,
    "status" "report_status" NOT NULL DEFAULT 'submitted',
    "upvote_count" INTEGER NOT NULL DEFAULT 0,
    "rejection_reason" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "archived_at" TIMESTAMPTZ(6),

    CONSTRAINT "reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_status_history" (
    "id" UUID NOT NULL,
    "report_id" UUID NOT NULL,
    "from_status" "report_status",
    "to_status" "report_status" NOT NULL,
    "changed_by" UUID,
    "reason" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_status_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "moderation_actions" (
    "id" UUID NOT NULL,
    "report_id" UUID NOT NULL,
    "admin_id" UUID NOT NULL,
    "action" "moderation_action" NOT NULL DEFAULT 'archive',
    "previous_status" "report_status" NOT NULL,
    "reason" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "moderation_actions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "reports_status_created_at_idx" ON "reports"("status", "created_at");

-- CreateIndex
CREATE INDEX "reports_institution_id_idx" ON "reports"("institution_id");

-- CreateIndex
CREATE INDEX "reports_reporter_id_idx" ON "reports"("reporter_id");

-- CreateIndex
CREATE INDEX "report_status_history_report_id_created_at_idx" ON "report_status_history"("report_id", "created_at");

-- CreateIndex
CREATE INDEX "report_status_history_changed_by_idx" ON "report_status_history"("changed_by");

-- CreateIndex
CREATE INDEX "moderation_actions_report_id_created_at_idx" ON "moderation_actions"("report_id", "created_at");

-- CreateIndex
CREATE INDEX "moderation_actions_admin_id_idx" ON "moderation_actions"("admin_id");

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "institutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_reporter_id_fkey" FOREIGN KEY ("reporter_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_status_history" ADD CONSTRAINT "report_status_history_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_status_history" ADD CONSTRAINT "report_status_history_changed_by_fkey" FOREIGN KEY ("changed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moderation_actions" ADD CONSTRAINT "moderation_actions_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moderation_actions" ADD CONSTRAINT "moderation_actions_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Custom constraints
ALTER TABLE "reports" ADD CONSTRAINT "reports_rejected_reason_required" CHECK ("status" <> 'rejected' OR "rejection_reason" IS NOT NULL);
ALTER TABLE "reports" ADD CONSTRAINT "reports_archived_at_required" CHECK ("status" <> 'archived' OR "archived_at" IS NOT NULL);
ALTER TABLE "reports" ADD CONSTRAINT "reports_upvote_count_non_negative" CHECK ("upvote_count" >= 0);
ALTER TABLE "moderation_actions" ADD CONSTRAINT "moderation_actions_reason_not_blank" CHECK (btrim("reason") <> '');
