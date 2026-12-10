-- CreateTable
CREATE TABLE "Discipline" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "tournamentId" TEXT NOT NULL,

    CONSTRAINT "Discipline_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Discipline_tournamentId_name_key" ON "Discipline"("tournamentId", "name");

-- CreateIndex
CREATE INDEX "Discipline_tournamentId_idx" ON "Discipline"("tournamentId");

-- AlterTable
ALTER TABLE "Category" ADD COLUMN "disciplineId" TEXT;

-- CreateIndex
CREATE INDEX "Category_disciplineId_idx" ON "Category"("disciplineId");

-- AddForeignKey
ALTER TABLE "Discipline" ADD CONSTRAINT "Discipline_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Category" ADD CONSTRAINT "Category_disciplineId_fkey" FOREIGN KEY ("disciplineId") REFERENCES "Discipline"("id") ON DELETE SET NULL ON UPDATE CASCADE;
