import { PrismaClient, DailySnapshot, Prisma } from '@prisma/client';
import { CreateDailySnapshotData } from '../types/habit.js';

export class DailySnapshotRepository {
  constructor(private prisma: PrismaClient) {}

  async create(data: CreateDailySnapshotData): Promise<DailySnapshot> {
    return this.prisma.dailySnapshot.create({
      data: {
        date: data.date,
        totalHabits: data.totalHabits,
        completedHabits: data.completedHabits,
        completionRate: data.completionRate,
        snapshotData: data.snapshotData as any,
      },
    });
  }

  async findByDate(date: Date): Promise<DailySnapshot | null> {
    return this.prisma.dailySnapshot.findUnique({
      where: { date },
    });
  }

  async findByDateRange(startDate: Date, endDate: Date): Promise<DailySnapshot[]> {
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

  async upsert(data: CreateDailySnapshotData): Promise<DailySnapshot> {
    return this.prisma.dailySnapshot.upsert({
      where: { date: data.date },
      update: {
        totalHabits: data.totalHabits,
        completedHabits: data.completedHabits,
        completionRate: data.completionRate,
        snapshotData: data.snapshotData as any,
      },
      create: {
        date: data.date,
        totalHabits: data.totalHabits,
        completedHabits: data.completedHabits,
        completionRate: data.completionRate,
        snapshotData: data.snapshotData as any,
      },
    });
  }

  async delete(date: Date): Promise<DailySnapshot> {
    return this.prisma.dailySnapshot.delete({
      where: { date },
    });
  }

  async getLatest(limit: number = 30): Promise<DailySnapshot[]> {
    return this.prisma.dailySnapshot.findMany({
      orderBy: { date: 'desc' },
      take: limit,
    });
  }

  async getAverageCompletionRate(startDate: Date, endDate: Date): Promise<number> {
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

  async getBestDay(startDate: Date, endDate: Date): Promise<DailySnapshot | null> {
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

  async getWorstDay(startDate: Date, endDate: Date): Promise<DailySnapshot | null> {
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

  async exists(date: Date): Promise<boolean> {
    const count = await this.prisma.dailySnapshot.count({
      where: { date },
    });
    return count > 0;
  }

  async createFromDailyRecords(date: Date): Promise<DailySnapshot> {
    // Get completion stats for the date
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

    // Create snapshot data with detailed information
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
        if (!Object.prototype.hasOwnProperty.call(acc, category)) {
          acc[category] = { total: 0, completed: 0 };
        }
        acc[category].total++;
        if (record.completedAt) {
          acc[category].completed++;
        }
        return acc;
      }, {} as Record<string, { total: number; completed: number }>),
    };

    return this.upsert({
      date,
      totalHabits,
      completedHabits: completedRecords,
      completionRate: new Prisma.Decimal(completionRate),
      snapshotData,
    });
  }
}