import { PrismaClient, DailyRecord } from '@prisma/client';
import { CreateDailyRecordData, DailyRecordWithHabit } from '../types/habit.js';
export declare class DailyRecordRepository {
    private prisma;
    constructor(prisma: PrismaClient);
    create(data: CreateDailyRecordData): Promise<DailyRecord>;
    findByDateAndHabit(date: Date, habitId: number): Promise<DailyRecord | null>;
    findByDate(date: Date): Promise<DailyRecordWithHabit[]>;
    findByDateRange(startDate: Date, endDate: Date): Promise<DailyRecordWithHabit[]>;
    upsert(date: Date, habitId: number, completedAt: Date | null): Promise<DailyRecord>;
    markCompleted(date: Date, habitId: number): Promise<DailyRecord>;
    markIncomplete(date: Date, habitId: number): Promise<DailyRecord>;
    delete(date: Date, habitId: number): Promise<DailyRecord>;
    getCompletionStats(date: Date): Promise<{
        total: number;
        completed: number;
    }>;
    getCompletionStatsForRange(startDate: Date, endDate: Date): Promise<Array<{
        date: Date;
        total: number;
        completed: number;
        completionRate: number;
    }>>;
    exists(date: Date, habitId: number): Promise<boolean>;
}
//# sourceMappingURL=DailyRecordRepository.d.ts.map