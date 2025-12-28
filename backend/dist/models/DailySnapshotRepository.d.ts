import { PrismaClient, DailySnapshot } from '@prisma/client';
import { CreateDailySnapshotData } from '../types/habit.js';
export declare class DailySnapshotRepository {
    private prisma;
    constructor(prisma: PrismaClient);
    create(data: CreateDailySnapshotData): Promise<DailySnapshot>;
    findByDate(date: Date): Promise<DailySnapshot | null>;
    findByDateRange(startDate: Date, endDate: Date): Promise<DailySnapshot[]>;
    upsert(data: CreateDailySnapshotData): Promise<DailySnapshot>;
    delete(date: Date): Promise<DailySnapshot>;
    getLatest(limit?: number): Promise<DailySnapshot[]>;
    getAverageCompletionRate(startDate: Date, endDate: Date): Promise<number>;
    getBestDay(startDate: Date, endDate: Date): Promise<DailySnapshot | null>;
    getWorstDay(startDate: Date, endDate: Date): Promise<DailySnapshot | null>;
    exists(date: Date): Promise<boolean>;
    createFromDailyRecords(date: Date): Promise<DailySnapshot>;
}
//# sourceMappingURL=DailySnapshotRepository.d.ts.map