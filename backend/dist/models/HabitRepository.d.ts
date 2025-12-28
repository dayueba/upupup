import { PrismaClient, Habit } from '@prisma/client';
import { CreateHabitData, UpdateHabitData, HabitFilter, HabitWithRecords } from '../types/habit.js';
export declare class HabitRepository {
    private prisma;
    constructor(prisma: PrismaClient);
    create(data: CreateHabitData): Promise<Habit>;
    findById(id: number): Promise<Habit | null>;
    findByIdWithRecords(id: number): Promise<HabitWithRecords | null>;
    findAll(filter?: HabitFilter): Promise<Habit[]>;
    findActive(): Promise<Habit[]>;
    update(id: number, data: UpdateHabitData): Promise<Habit>;
    delete(id: number): Promise<Habit>;
    exists(id: number): Promise<boolean>;
    countByCategory(): Promise<Record<string, number>>;
}
//# sourceMappingURL=HabitRepository.d.ts.map