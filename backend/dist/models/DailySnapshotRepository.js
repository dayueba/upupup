"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DailySnapshotRepository = void 0;
const client_1 = require("@prisma/client");
class DailySnapshotRepository {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async create(data) {
        return this.prisma.dailySnapshot.create({
            data: {
                date: data.date,
                totalHabits: data.totalHabits,
                completedHabits: data.completedHabits,
                completionRate: data.completionRate,
                snapshotData: data.snapshotData,
            },
        });
    }
    async findByDate(date) {
        return this.prisma.dailySnapshot.findUnique({
            where: { date },
        });
    }
    async findByDateRange(startDate, endDate) {
        return this.prisma.dailySnapshot.findMany({
            where: {
                date: {
                    gte: startDate,
                    lte: endDate,
                },
            },
            orderBy: { date: 'desc' },
        });
    }
    async upsert(data) {
        return this.prisma.dailySnapshot.upsert({
            where: { date: data.date },
            update: {
                totalHabits: data.totalHabits,
                completedHabits: data.completedHabits,
                completionRate: data.completionRate,
                snapshotData: data.snapshotData,
            },
            create: {
                date: data.date,
                totalHabits: data.totalHabits,
                completedHabits: data.completedHabits,
                completionRate: data.completionRate,
                snapshotData: data.snapshotData,
            },
        });
    }
    async delete(date) {
        return this.prisma.dailySnapshot.delete({
            where: { date },
        });
    }
    async getLatest(limit = 30) {
        return this.prisma.dailySnapshot.findMany({
            orderBy: { date: 'desc' },
            take: limit,
        });
    }
    async getAverageCompletionRate(startDate, endDate) {
        const result = await this.prisma.dailySnapshot.aggregate({
            where: {
                date: {
                    gte: startDate,
                    lte: endDate,
                },
            },
            _avg: {
                completionRate: true,
            },
        });
        return Number(result._avg.completionRate) || 0;
    }
    async getBestDay(startDate, endDate) {
        return this.prisma.dailySnapshot.findFirst({
            where: {
                date: {
                    gte: startDate,
                    lte: endDate,
                },
            },
            orderBy: { completionRate: 'desc' },
        });
    }
    async getWorstDay(startDate, endDate) {
        return this.prisma.dailySnapshot.findFirst({
            where: {
                date: {
                    gte: startDate,
                    lte: endDate,
                },
            },
            orderBy: { completionRate: 'asc' },
        });
    }
    async exists(date) {
        const count = await this.prisma.dailySnapshot.count({
            where: { date },
        });
        return count > 0;
    }
    async createFromDailyRecords(date) {
        const [totalHabits, completedRecords, allRecords] = await Promise.all([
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
            this.prisma.dailyRecord.findMany({
                where: {
                    date,
                    habit: { isActive: true },
                },
                include: {
                    habit: {
                        select: {
                            id: true,
                            title: true,
                            category: true,
                        },
                    },
                },
            }),
        ]);
        const completionRate = totalHabits > 0 ? completedRecords / totalHabits : 0;
        const snapshotData = {
            records: allRecords.map(record => ({
                habitId: record.habitId,
                habitTitle: record.habit.title,
                habitCategory: record.habit.category,
                completed: record.completedAt !== null,
                completedAt: record.completedAt?.toISOString(),
            })),
            categories: allRecords.reduce((acc, record) => {
                const category = record.habit.category || 'uncategorized';
                if (!acc[category]) {
                    acc[category] = { total: 0, completed: 0 };
                }
                acc[category].total++;
                if (record.completedAt) {
                    acc[category].completed++;
                }
                return acc;
            }, {}),
        };
        return this.upsert({
            date,
            totalHabits,
            completedHabits: completedRecords,
            completionRate: new client_1.Prisma.Decimal(completionRate),
            snapshotData,
        });
    }
}
exports.DailySnapshotRepository = DailySnapshotRepository;
//# sourceMappingURL=DailySnapshotRepository.js.map