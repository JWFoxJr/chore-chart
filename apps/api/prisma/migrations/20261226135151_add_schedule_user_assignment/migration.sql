-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ChoreSchedule" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "choreId" TEXT NOT NULL,
    "userId" TEXT,
    "sunday" BOOLEAN NOT NULL DEFAULT false,
    "monday" BOOLEAN NOT NULL DEFAULT false,
    "tuesday" BOOLEAN NOT NULL DEFAULT false,
    "wednesday" BOOLEAN NOT NULL DEFAULT false,
    "thursday" BOOLEAN NOT NULL DEFAULT false,
    "friday" BOOLEAN NOT NULL DEFAULT false,
    "saturday" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ChoreSchedule_choreId_fkey" FOREIGN KEY ("choreId") REFERENCES "Chore" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ChoreSchedule_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_ChoreSchedule" ("active", "choreId", "createdAt", "friday", "id", "monday", "saturday", "sunday", "thursday", "tuesday", "updatedAt", "wednesday") SELECT "active", "choreId", "createdAt", "friday", "id", "monday", "saturday", "sunday", "thursday", "tuesday", "updatedAt", "wednesday" FROM "ChoreSchedule";
DROP TABLE "ChoreSchedule";
ALTER TABLE "new_ChoreSchedule" RENAME TO "ChoreSchedule";
CREATE INDEX "ChoreSchedule_choreId_active_idx" ON "ChoreSchedule"("choreId", "active");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
