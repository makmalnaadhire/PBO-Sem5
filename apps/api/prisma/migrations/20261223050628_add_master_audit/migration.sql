-- CreateEnum
CREATE TYPE "template_status" AS ENUM ('draft', 'active', 'archived');

-- CreateTable
CREATE TABLE "zones" (
    "id" UUID NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "zones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "indicators" (
    "id" UUID NOT NULL,
    "zone_id" UUID NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "indicators_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "checklist_template_versions" (
    "id" UUID NOT NULL,
    "version_number" INTEGER NOT NULL,
    "status" "template_status" NOT NULL DEFAULT 'draft',
    "created_by" UUID,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "activated_at" TIMESTAMPTZ(6),

    CONSTRAINT "checklist_template_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "weights" (
    "id" UUID NOT NULL,
    "template_version_id" UUID NOT NULL,
    "indicator_id" UUID NOT NULL,
    "zone_name" VARCHAR(150) NOT NULL,
    "zone_description" TEXT,
    "zone_sort_order" INTEGER NOT NULL,
    "indicator_name" VARCHAR(200) NOT NULL,
    "indicator_description" TEXT,
    "indicator_sort_order" INTEGER NOT NULL,
    "weight" DECIMAL(12,4) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "weights_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "zones_is_active_sort_order_idx" ON "zones"("is_active", "sort_order");

-- CreateIndex
CREATE INDEX "indicators_zone_id_is_active_sort_order_idx" ON "indicators"("zone_id", "is_active", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "checklist_template_versions_version_number_key" ON "checklist_template_versions"("version_number");

-- CreateIndex
CREATE INDEX "checklist_template_versions_status_idx" ON "checklist_template_versions"("status");

-- CreateIndex
CREATE INDEX "weights_indicator_id_idx" ON "weights"("indicator_id");

-- CreateIndex
CREATE UNIQUE INDEX "weights_template_version_id_indicator_id_key" ON "weights"("template_version_id", "indicator_id");

-- AddForeignKey
ALTER TABLE "indicators" ADD CONSTRAINT "indicators_zone_id_fkey" FOREIGN KEY ("zone_id") REFERENCES "zones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checklist_template_versions" ADD CONSTRAINT "checklist_template_versions_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weights" ADD CONSTRAINT "weights_template_version_id_fkey" FOREIGN KEY ("template_version_id") REFERENCES "checklist_template_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weights" ADD CONSTRAINT "weights_indicator_id_fkey" FOREIGN KEY ("indicator_id") REFERENCES "indicators"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Custom constraints
ALTER TABLE "weights" ADD CONSTRAINT "weights_weight_non_negative" CHECK ("weight" >= 0);
CREATE UNIQUE INDEX "checklist_template_versions_one_open_per_status_idx" ON "checklist_template_versions"("status") WHERE "status" IN ('draft', 'active');
