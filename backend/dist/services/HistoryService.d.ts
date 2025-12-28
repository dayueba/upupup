import { DailySnapshotRepository } from '../models/DailySnapshotRepository.js';
import { DailyRecordRepository } from '../models/DailyRecordRepository.js';
import { HabitRepository } from '../models/HabitRepository.js';
import { DailySnapshot, HistoryResponse, DailyProgressResponse } from '../types/habit.js';
export declare class HistoryService {
    private dailySnapshotRepository;
    private dailyRecordRepository;
    private habitRepository;
    constructor(dailySnapshotRepository: DailySnapshotRepository, dailyRecordRepository: DailyRecordRepository, habitRepository: HabitRepository);
    getHistoryOverview(startDate: Date, endDate: Date): Promise<HistoryResponse[]>;
    getHistoryForDate(date: Date): Promise<DailyProgressResponse | null>;
    createDailySnapshot(date: Date): Promise<DailySnapshot>;
    updateDailySnapshot(date: Date): Promise<DailySnapshot>;
    getRecentHistory(days?: number): Promise<HistoryResponse[]>;
    getCompletionStatistics(startDate: Date, endDate: Date): Promise<{
        averageCompletionRate: number;
        bestDay: HistoryResponse | null;
        worstDay: HistoryResponse | null;
        totalDays: number;
        daysWithData: number;
    }>;
    getHabitTrends(habitId: number, days?: number): Promise<Array<{
        date: string;
        completed: boolean;
    }>>;
    getCategoryStatistics(date: Date): Promise<Record<string, {
        total: number;
        completed: number;
        completionRate: number;
    }>>;
    backfillSnapshots(startDate: Date, endDate: Date): Promise<DailySnapshot[]>;
    private buildProgressFromSnapshot;
}
//# sourceMappingURL=HistoryService.d.ts.map