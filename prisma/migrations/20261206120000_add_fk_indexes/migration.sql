-- CreateIndex
CREATE INDEX IF NOT EXISTS "Tournament_startDate_idx" ON "Tournament"("startDate");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Club_tournamentId_idx" ON "Club"("tournamentId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "TimeRow_tournamentId_idx" ON "TimeRow"("tournamentId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Category_tournamentId_idx" ON "Category"("tournamentId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Match_categoryId_idx" ON "Match"("categoryId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Match_tournamentId_idx" ON "Match"("tournamentId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Match_fighter1Id_idx" ON "Match"("fighter1Id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Match_fighter2Id_idx" ON "Match"("fighter2Id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Fighter_categoryId_idx" ON "Fighter"("categoryId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Fighter_clubId_idx" ON "Fighter"("clubId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Fighter_tournamentId_idx" ON "Fighter"("tournamentId");
