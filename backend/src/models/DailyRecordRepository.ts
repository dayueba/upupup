import { PrismaClient, DailyRecord, Prisma } from '@prisma/client';
import { 
  CreateDailyRecordData, 
  DailyRecordWithHabit,
  DateRange 
} from '../types/habit.js';

export class DailyRecordRepository {
  constructor(private prisma: PrismaClient) {}

  async create(data: CreateDailyRecordData): Promise<DailyRecord> {
    return this.prisma.dailyRecord.create({
      data: {
        date: data.date,
        habitId: data.habitId,
        completedAt: data.completedAt,
      },
    });
  }

  async findByDateAndHabit(date: Date, habitId: number): Promise<DailyRecord | null> {
    return this.prisma.dailyRecord.findUnique({
      where: {
        date_habitId: {
          date,
          habitId,
        },
      },
    });
  }

  async findByDate(date: Date): Promise<DailyRecordWithHabit[]> {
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

  async findByDateRange(startDate: Date, endDate: Date): Promise<DailyRecordWithHabit[]> {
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

  async upsert(date: Date, habitId: number, completedAt: Date | null): Promise<DailyRecord> {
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

  async markCompleted(date: Date, habitId: number): Promise<DailyRecord> {
    return this.upsert(date, habitId, new Date());
  }

  async markIncomplete(date: Date, habitId: number): Promise<DailyRecord> {
    return this.upsert(date, habitId, null);
  }

  async delete(date: Date, habitId: number): Promise<DailyRecord> {
    return this.prisma.dailyRecord.delete({
      where: {
        date_habitId: {
          date,
          habitId,
        },
      },
    });
  }

  async getCompletionStats(date: Date): Promise<{ total: number; completed: number }> {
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

  async getCompletionStatsForRange(startDate: Date, endDate: Date): Promise<Array<{
    date: Date;
    total: number;
    completed: number;
    completionRate: number;
  }>> {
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

    // Get total active habits count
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

  async exists(date: Date, habitId: number): Promise<boolean> {
    const count = await this.prisma.dailyRecord.count({
      where: {
        date,
        habitId,
      },
    });
    return count > 0;
  }
}