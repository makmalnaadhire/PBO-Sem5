-- AlterTable
ALTER TABLE "indicators" ADD COLUMN     "is_critical" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "weights" ADD COLUMN     "indicator_critical" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "score_snapshots" ADD COLUMN     "computed_score" DECIMAL(6,2),
ADD COLUMN     "critical_indicator_ids" UUID[] NOT NULL DEFAULT ARRAY[]::UUID[];
