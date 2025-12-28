import { PrismaClient, Habit, Prisma } from '@prisma/client';
import { 
  CreateHabitData, 
  UpdateHabitData, 
  HabitFilter,
  HabitWithRecords 
} from '../types/habit.js';

export class HabitRepository {
  constructor(private prisma: PrismaClient) {}

  async create(data: CreateHabitData): Promise<Habit> {
    return this.prisma.habit.create({
      data: {
        title: data.title,
        description: data.description,
        category: data.category,
        scientificSource: data.scientificSource,
        isDefault: data.isDefault,
        isActive: data.isActive,
      },
    });
  }

  async findById(id: number): Promise<Habit | null> {
    return this.prisma.habit.findUnique({
      where: { id },
    });
  }

  async findByIdWithRecords(id: number): Promise<HabitWithRecords | null> {
    return this.prisma.habit.findUnique({
      where: { id },
      include: {
        dailyRecords: {
          orderBy: { date: 'desc' },
          take: 30, // Last 30 days
        },
      },
    });
  }

  async findAll(filter?: HabitFilter): Promise<Habit[]> {
    const where: Prisma.HabitWhereInput = {};
    
    if (filter?.category) {
      where.category = filter.category;
    }
    
    if (filter?.isActive !== undefined) {
      where.isActive = filter.isActive;
    }
    
    if (filter?.isDefault !== undefined) {
      where.isDefault = filter.isDefault;
    }

    return this.prisma.habit.findMany({
      where,
      orderBy: [
        { isDefault: 'desc' },
        { createdAt: 'asc' },
      ],
    });
  }

  async findActive(): Promise<Habit[]> {
    return this.prisma.habit.findMany({
      where: { isActive: true },
      orderBy: [
        { isDefault: 'desc' },
        { createdAt: 'asc' },
      ],
    });
  }

  async update(id: number, data: UpdateHabitData): Promise<Habit> {
    return this.prisma.habit.update({
      where: { id },
      data: {
        ...(data.title && { title: data.title }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.category !== undefined && { category: data.category }),
        ...(data.scientificSource !== undefined && { scientificSource: data.scientificSource }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
      },
    });
  }

  async delete(id: number): Promise<Habit> {
    return this.prisma.habit.delete({
      where: { id },
    });
  }

  async exists(id: number): Promise<boolean> {
    const count = await this.prisma.habit.count({
      where: { id },
    });
    return count > 0;
  }

  async countByCategory(): Promise<Record<string, number>> {
    const result = await this.prisma.habit.groupBy({
      by: ['category'],
      _count: {
        id: true,
      },
      where: {
        isActive: true,
      },
    });

    return result.reduce((acc, item) => {
      acc[item.category || 'uncategorized'] = item._count.id;
      return acc;
    }, {} as Record<string, number>);
  }
}