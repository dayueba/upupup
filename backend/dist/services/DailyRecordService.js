"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DailyRecordService = void 0;
const date_fns_1 = require("date-fns");
class DailyRecordService {
    dailyRecordRepository;
    habitRepository;
    constructor(dailyRecordRepository, habitRepository) {
        this.dailyRecordRepository = dailyRecordRepository;
        this.habitRepository = habitRepository;
    }
    async generateDailyTaskList(date) {
        const normalizedDate = (0, date_fns_1.startOfDay)(date);
        const activeHabits = await this.habitRepository.findActive();
        const existingRecords = await this.dailyRecordRepository.findByDate(normalizedDate);
        const existingHabitIds = new Set(existingRecords.map(record => record.habitId));
        const newRecords = [];
        for (const habit of activeHabits) {
            if (!existingHabitIds.has(habit.id)) {
                const newRecord = await this.dailyRecordRepository.create({
                    date: normalizedDate,
                    habitId: habit.id,
                    completedAt: null,
                });
                newRecords.push(newRecord);
            }
        }
        const allRecords = await this.dailyRecordRepository.findByDate(normalizedDate);
        return this.buildDailyProgressResponse(normalizedDate, allRecords);
    }
    async getDailyProgress(date) {
        const normalizedDate = (0, date_fns_1.startOfDay)(date);
        const records = await this.dailyRecordRepository.findByDate(normalizedDate);
        if (records.length === 0) {
            return this.generateDailyTaskList(normalizedDate);
        }
        return this.buildDailyProgressResponse(normalizedDate, records);
    }
    async toggleHabitCompletion(date, habitId) {
        const normalizedDate = (0, date_fns_1.startOfDay)(date);
        const habit = await this.habitRepository.findById(habitId);
        if (!habit) {
            throw new Error(`Habit with id ${habitId} not found`);
        }
        if (!habit.isActive) {
            throw new Error(`Habit with id ${habitId} is not active`);
        }
        const existingRecord = await this.dailyRecordRepository.findByDateAndHabit(normalizedDate, habitId);
        const isCurrentlyCompleted = existingRecord?.completedAt !== null;
        const newCompletedAt = isCurrentlyCompleted ? null : new Date();
        const updatedRecord = await this.dailyRecordRepository.upsert(normalizedDate, habitId, newCompletedAt);
        return this.toDailyRecordResponse(updatedRecord, habit);
    }
    async markHabitCompleted(date, habitId) {
        const normalizedDate = (0, date_fns_1.startOfDay)(date);
        const habit = await this.habitRepository.findById(habitId);
        if (!habit) {
            throw new Error(`Habit with id ${habitId} not found`);
        }
        if (!habit.isActive) {
            throw new Error(`Habit with id ${habitId} is not active`);
        }
        const updatedRecord = await this.dailyRecordRepository.markCompleted(normalizedDate, habitId);
        return this.toDailyRecordResponse(updatedRecord, habit);
    }
    async markHabitIncomplete(date, habitId) {
        const normalizedDate = (0, date_fns_1.startOfDay)(date);
        const habit = await this.habitRepository.findById(habitId);
        if (!habit) {
            throw new Error(`Habit with id ${habitId} not found`);
        }
        const updatedRecord = await this.dailyRecordRepository.markIncomplete(normalizedDate, habitId);
        return this.toDailyRecordResponse(updatedRecord, habit);
    }
    async resetTasksForNewDay(date) {
        const normalizedDate = (0, date_fns_1.startOfDay)(date);
        const activeHabits = await this.habitRepository.findActive();
        const records = [];
        for (const habit of activeHabits) {
            const existingRecord = await this.dailyRecordRepository.findByDateAndHabit(normalizedDate, habit.id);
            if (!existingRecord) {
                const newRecord = await this.dailyRecordRepository.create({
                    date: normalizedDate,
                    habitId: habit.id,
                    completedAt: null,
                });
                records.push(newRecord);
            }
            else {
                records.push(existingRecord);
            }
        }
        const recordsWithHabits = await this.dailyRecordRepository.findByDate(normalizedDate);
        return this.buildDailyProgressResponse(normalizedDate, recordsWithHabits);
    }
    async getCompletionStats(date) {
        const normalizedDate = (0, date_fns_1.startOfDay)(date);
        const stats = await this.dailyRecordRepository.getCompletionStats(normalizedDate);
        return {
            ...stats,
            completionRate: stats.total > 0 ? stats.completed / stats.total : 0,
        };
    }
    async getCompletionStatsForRange(startDate, endDate) {
        const normalizedStartDate = (0, date_fns_1.startOfDay)(startDate);
        const normalizedEndDate = (0, date_fns_1.startOfDay)(endDate);
        const stats = await this.dailyRecordRepository.getCompletionStatsForRange(normalizedStartDate, normalizedEndDate);
        return stats.map(stat => ({
            ...stat,
            date: (0, date_fns_1.format)(stat.date, 'yyyy-MM-dd'),
        }));
    }
    async shouldResetTasks(currentDate) {
        const normalizedDate = (0, date_fns_1.startOfDay)(currentDate);
        const today = (0, date_fns_1.startOfDay)(new Date());
        if (normalizedDate.getTime() === today.getTime()) {
            const records = await this.dailyRecordRepository.findByDate(normalizedDate);
            const activeHabits = await this.habitRepository.findActive();
            return records.length < activeHabits.length;
        }
        return false;
    }
    buildDailyProgressResponse(date, records) {
        const completedCount = records.filter(record => record.completedAt !== null).length;
        const totalCount = records.length;
        return {
            date: (0, date_fns_1.format)(date, 'yyyy-MM-dd'),
            records: records.map(record => this.toDailyRecordResponse(record, record.habit)),
            totalHabits: totalCount,
            completedHabits: completedCount,
            completionRate: totalCount > 0 ? completedCount / totalCount : 0,
        };
    }
    toDailyRecordResponse(record, habit) {
        return {
            id: record.id,
            date: (0, date_fns_1.format)(record.date, 'yyyy-MM-dd'),
            habitId: record.habitId,
            completedAt: record.completedAt ? record.completedAt.toISOString() : null,
            habit: {
                id: habit.id,
                title: habit.title,
                description: habit.description,
                category: habit.category,
                scientificSource: habit.scientificSource,
                isDefault: habit.isDefault,
                isActive: habit.isActive,
            },
        };
    }
}
exports.DailyRecordService = DailyRecordService;
//# sourceMappingURL=DailyRecordService.js.map