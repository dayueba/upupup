import { DailyRecordRepository } from '../models/DailyRecordRepository.js';
import { HabitRepository } from '../models/HabitRepository.js';
import { DailyRecordResponse, DailyProgressResponse } from '../types/habit.js';
export declare class DailyRecordService {
    private dailyRecordRepository;
    private habitRepository;
    constructor(dailyRecordRepository: DailyRecordRepository, habitRepository: HabitRepository);
    generateDailyTaskList(date: Date): Promise<DailyProgressResponse>;
    getDailyProgress(date: Date): Promise<DailyProgressResponse>;
    toggleHabitCompletion(date: Date, habitId: number): Promise<DailyRecordResponse>;
    markHabitCompleted(date: Date, habitId: number): Promise<DailyRecordResponse>;
    markHabitIncomplete(date: Date, habitId: number): Promise<DailyRecordResponse>;
    resetTasksForNewDay(date: Date): Promise<DailyProgressResponse>;
    getCompletionStats(date: Date): Promise<{
        total: number;
        completed: number;
        completionRate: number;
    }>;
    getCompletionStatsForRange(startDate: Date, endDate: Date): Promise<Array<{
        date: string;
        total: number;
        completed: number;
        completionRate: number;
    }>>;
    shouldResetTasks(currentDate: Date): Promise<boolean>;
    private buildDailyProgressResponse;
    private toDailyRecordResponse;
}
//# sourceMappingURL=DailyRecordService.d.ts.map