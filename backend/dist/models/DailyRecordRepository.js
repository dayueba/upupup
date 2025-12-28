"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DailyRecordRepository = void 0;
class DailyRecordRepository {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async create(data) {
        return this.prisma.dailyRecord.create({
            data: {
                date: data.date,
                habitId: data.habitId,
                completedAt: data.completedAt,
            },
        });
    }
    async findByDateAndHabit(date, habitId) {
        return this.prisma.dailyRecord.findUnique({
            where: {
                date_habitId: {
                    date,
                    habitId,
                },
            },
        });
    }
    async findByDate(date) {
        return this.prisma.dailyRecord.findMany({
            where: { date },
            include: {
                habit: true,
            },
            orderBy: {
                habit: {
                    title: 'asc',
                },
            },
        });
    }
    async findByDateRange(startDate, endDate) {
        return this.prisma.dailyRecord.findMany({
            where: {
                date: {
                    gte: startDate,
                    lte: endDate,
                },
            },
            include: {
                habit: true,
            },
            orderBy: [
                { date: 'desc' },
                { habit: { title: 'asc' } },
            ],
        });
    }
    async upsert(date, habitId, completedAt) {
        return this.prisma.dailyRecord.upsert({
            where: {
                date_habitId: {
                    date,
                    habitId,
                },
            },
            update: {
                completedAt,
            },
            create: {
                date,
                habitId,
                completedAt,
            },
        });
    }
    async markCompleted(date, habitId) {
        return this.upsert(date, habitId, new Date());
    }
    async markIncomplete(date, habitId) {
        return this.upsert(date, habitId, null);
    }
    async delete(date, habitId) {
        return this.prisma.dailyRecord.delete({
            where: {
                date_habitId: {
                    date,
                    habitId,
                },
            },
        });
    }
    async getCompletionStats(date) {
        const [total, completed] = await Promise.all([
            this.prisma.habit.count({
                where: { isActive: true },
            }),
            this.prisma.dailyRecord.count({
                where: {
                    date,
                    completedAt: { not: null },
                    habit: { isActive: true },
                },
            }),
        ]);
        return { total, completed };
    }
    async getCompletionStatsForRange(startDate, endDate) {
        const records = await this.prisma.dailyRecord.groupBy({
            by: ['date'],
            where: {
                date: {
                    gte: startDate,
                    lte: endDate,
                },
                habit: { isActive: true },
            },
            _count: {
                id: true,
                completedAt: true,
            },
        });
        const totalActiveHabits = await this.prisma.habit.count({
            where: { isActive: true },
        });
        return records.map(record => ({
            date: record.date,
            total: totalActiveHabits,
            completed: record._count.completedAt || 0,
            completionRate: totalActiveHabits > 0 ? (record._count.completedAt || 0) / totalActiveHabits : 0,
        }));
    }
    async exists(date, habitId) {
        const count = await this.prisma.dailyRecord.count({
            where: {
                date,
                habitId,
            },
        });
        return count > 0;
    }
}
exports.DailyRecordRepository = DailyRecordRepository;
//# sourceMappingURL=DailyRecordRepository.js.map