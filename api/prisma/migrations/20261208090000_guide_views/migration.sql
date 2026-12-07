-- AlterTable
ALTER TABLE "Guide" ADD COLUMN     "views" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX "Guide_views_idx" ON "Guide"("views");
