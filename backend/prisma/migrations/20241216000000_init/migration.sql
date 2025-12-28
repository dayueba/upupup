-- CreateTable
CREATE TABLE "habits" (
    "id" SERIAL NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "category" VARCHAR(100),
    "scientific_source" VARCHAR(500),
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "habits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_records" (
    "id" SERIAL NOT NULL,
    "date" DATE NOT NULL,
    "habit_id" INTEGER NOT NULL,
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_snapshots" (
    "id" SERIAL NOT NULL,
    "date" DATE NOT NULL,
    "total_habits" INTEGER NOT NULL,
    "completed_habits" INTEGER NOT NULL,
    "completion_rate" DECIMAL(5,2) NOT NULL,
    "snapshot_data" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "daily_records_date_habit_id_key" ON "daily_records"("date", "habit_id");

-- CreateIndex
CREATE UNIQUE INDEX "daily_snapshots_date_key" ON "daily_snapshots"("date");

-- CreateIndex
CREATE INDEX "daily_records_date_idx" ON "daily_records"("date");

-- CreateIndex
CREATE INDEX "daily_records_habit_id_idx" ON "daily_records"("habit_id");

-- CreateIndex
CREATE INDEX "daily_snapshots_date_idx" ON "daily_snapshots"("date");

-- CreateIndex
CREATE INDEX "habits_is_active_idx" ON "habits"("is_active");

-- CreateIndex
CREATE INDEX "habits_category_idx" ON "habits"("category");

-- AddForeignKey
ALTER TABLE "daily_records" ADD CONSTRAINT "daily_records_habit_id_fkey" FOREIGN KEY ("habit_id") REFERENCES "habits"("id") ON DELETE CASCADE ON UPDATE CASCADE;