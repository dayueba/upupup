"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HistoryService = void 0;
const date_fns_1 = require("date-fns");
class HistoryService {
    dailySnapshotRepository;
    dailyRecordRepository;
    habitRepository;
    constructor(dailySnapshotRepository, dailyRecordRepository, habitRepository) {
        this.dailySnapshotRepository = dailySnapshotRepository;
        this.dailyRecordRepository = dailyRecordRepository;
        this.habitRepository = habitRepository;
    }
    async getHistoryOverview(startDate, endDate) {
        const normalizedStartDate = (0, date_fns_1.startOfDay)(startDate);
        const normalizedEndDate = (0, date_fns_1.startOfDay)(endDate);
        const snapshots = await this.dailySnapshotRepository.findByDateRange(normalizedStartDate, normalizedEndDate);
        return snapshots.map(snapshot => ({
            date: (0, date_fns_1.format)(snapshot.date, 'yyyy-MM-dd'),
            totalHabits: snapshot.totalHabits,
            completedHabits: snapshot.completedHabits,
            completionRate: Number(snapshot.completionRate),
        }));
    }
    async getHistoryForDate(date) {
        const normalizedDate = (0, date_fns_1.startOfDay)(date);
        const snapshot = await this.dailySnapshotRepository.findByDate(normalizedDate);
        if (snapshot && snapshot.snapshotData) {
            return this.buildProgressFromSnapshot(snapshot);
        }
        const records = await this.dailyRecordRepository.findByDate(normalizedDate);
        if (records.length === 0) {
            return null;
        }
        const completedCount = records.filter(record => record.completedAt !== null).length;
        return {
            date: (0, date_fns_1.format)(normalizedDate, 'yyyy-MM-dd'),
            records: records.map(record => ({
                id: record.id,
                date: (0, date_fns_1.format)(record.date, 'yyyy-MM-dd'),
                habitId: record.habitId,
                completedAt: record.completedAt ? record.completedAt.toISOString() : null,
                habit: record.habit ? {
                    id: record.habit.id,
                    title: record.habit.title,
                    description: record.habit.description,
                    category: record.habit.category,
                    scientificSource: record.habit.scientificSource,
                    isDefault: record.habit.isDefault,
                    isActive: record.habit.isActive,
                } : undefined,
            })),
            totalHabits: records.length,
            completedHabits: completedCount,
            completionRate: records.length > 0 ? completedCount / records.length : 0,
        };
    }
    async createDailySnapshot(date) {
        const normalizedDate = (0, date_fns_1.startOfDay)(date);
        const existingSnapshot = await this.dailySnapshotRepository.findByDate(normalizedDate);
        if (existingSnapshot) {
            return existingSnapshot;
        }
        return this.dailySnapshotRepository.createFromDailyRecords(normalizedDate);
    }
    async updateDailySnapshot(date) {
        const normalizedDate = (0, date_fns_1.startOfDay)(date);
        return this.dailySnapshotRepository.createFromDailyRecords(normalizedDate);
    }
    async getRecentHistory(days = 30) {
        const endDate = (0, date_fns_1.startOfDay)(new Date());
        const startDate = (0, date_fns_1.subDays)(endDate, days - 1);
        return this.getHistoryOverview(startDate, endDate);
    }
    async getCompletionStatistics(startDate, endDate) {
        const normalizedStartDate = (0, date_fns_1.startOfDay)(startDate);
        const normalizedEndDate = (0, date_fns_1.startOfDay)(endDate);
        const [averageRate, bestSnapshot, worstSnapshot, allSnapshots] = await Promise.all([
            this.dailySnapshotRepository.getAverageCompletionRate(normalizedStartDate, normalizedEndDate),
            this.dailySnapshotRepository.getBestDay(normalizedStartDate, normalizedEndDate),
            this.dailySnapshotRepository.getWorstDay(normalizedStartDate, normalizedEndDate),
            this.dailySnapshotRepository.findByDateRange(normalizedStartDate, normalizedEndDate),
        ]);
        const totalDays = Math.ceil((normalizedEndDate.getTime() - normalizedStartDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        return {
            averageCompletionRate: averageRate,
            bestDay: bestSnapshot ? {
                date: (0, date_fns_1.format)(bestSnapshot.date, 'yyyy-MM-dd'),
                totalHabits: bestSnapshot.totalHabits,
                completedHabits: bestSnapshot.completedHabits,
                completionRate: Number(bestSnapshot.completionRate),
            } : null,
            worstDay: worstSnapshot ? {
                date: (0, date_fns_1.format)(worstSnapshot.date, 'yyyy-MM-dd'),
                totalHabits: worstSnapshot.totalHabits,
                completedHabits: worstSnapshot.completedHabits,
                completionRate: Number(worstSnapshot.completionRate),
            } : null,
            totalDays,
            daysWithData: allSnapshots.length,
        };
    }
    async getHabitTrends(habitId, days = 30) {
        const endDate = (0, date_fns_1.startOfDay)(new Date());
        const startDate = (0, date_fns_1.subDays)(endDate, days - 1);
        const records = await this.dailyRecordRepository.findByDateRange(startDate, endDate);
        const habitRecords = records.filter(record => record.habitId === habitId);
        const recordMap = new Map();
        habitRecords.forEach(record => {
            const dateKey = (0, date_fns_1.format)(record.date, 'yyyy-MM-dd');
            recordMap.set(dateKey, record.completedAt !== null);
        });
        const trends = [];
        let currentDate = startDate;
        while (currentDate <= endDate) {
            const dateKey = (0, date_fns_1.format)(currentDate, 'yyyy-MM-dd');
            trends.push({
                date: dateKey,
                completed: recordMap.get(dateKey) || false,
            });
            currentDate = (0, date_fns_1.addDays)(currentDate, 1);
        }
        return trends;
    }
    async getCategoryStatistics(date) {
        const normalizedDate = (0, date_fns_1.startOfDay)(date);
        const snapshot = await this.dailySnapshotRepository.findByDate(normalizedDate);
        if (snapshot && snapshot.snapshotData && typeof snapshot.snapshotData === 'object') {
            const data = snapshot.snapshotData;
            if (data.categories) {
                const result = {};
                for (const [category, stats] of Object.entries(data.categories)) {
                    result[category] = {
                        total: stats.total,
                        completed: stats.completed,
                        completionRate: stats.total > 0 ? stats.completed / stats.total : 0,
                    };
                }
                return result;
            }
        }
        const records = await this.dailyRecordRepository.findByDate(normalizedDate);
        const categoryStats = {};
        records.forEach(record => {
            const category = record.habit?.category || 'uncategorized';
            if (!categoryStats[category]) {
                categoryStats[category] = { total: 0, completed: 0 };
            }
            categoryStats[category].total++;
            if (record.completedAt) {
                categoryStats[category].completed++;
            }
        });
        const result = {};
        for (const [category, stats] of Object.entries(categoryStats)) {
            result[category] = {
                ...stats,
                completionRate: stats.total > 0 ? stats.completed / stats.total : 0,
            };
        }
        return result;
    }
    async backfillSnapshots(startDate, endDate) {
        const normalizedStartDate = (0, date_fns_1.startOfDay)(startDate);
        const normalizedEndDate = (0, date_fns_1.startOfDay)(endDate);
        const snapshots = [];
        let currentDate = normalizedStartDate;
        while (currentDate <= normalizedEndDate) {
            const existingSnapshot = await this.dailySnapshotRepository.findByDate(currentDate);
            if (!existingSnapshot) {
                const records = await this.dailyRecordRepository.findByDate(currentDate);
                if (records.length > 0) {
                    const snapshot = await this.dailySnapshotRepository.createFromDailyRecords(currentDate);
                    snapshots.push(snapshot);
                }
            }
            currentDate = (0, date_fns_1.addDays)(currentDate, 1);
        }
        return snapshots;
    }
    buildProgressFromSnapshot(snapshot) {
        const snapshotData = snapshot.snapshotData;
        return {
            date: (0, date_fns_1.format)(snapshot.date, 'yyyy-MM-dd'),
            records: snapshotData?.records?.map((record) => ({
                id: 0,
                date: (0, date_fns_1.format)(snapshot.date, 'yyyy-MM-dd'),
                habitId: record.habitId,
                completedAt: record.completedAt,
                habit: {
                    id: record.habitId,
                    title: record.habitTitle,
                    description: null,
                    category: record.habitCategory,
                    scientificSource: null,
                    isDefault: false,
                    isActive: true,
                },
            })) || [],
            totalHabits: snapshot.totalHabits,
            completedHabits: snapshot.completedHabits,
            completionRate: Number(snapshot.completionRate),
        };
    }
}
exports.HistoryService = HistoryService;
//# sourceMappingURL=HistoryService.js.map