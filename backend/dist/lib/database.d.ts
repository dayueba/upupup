import { PrismaClient } from '@prisma/client';
import { HabitRepository, DailyRecordRepository, DailySnapshotRepository } from '../models/index.js';
declare global {
    var __prisma: PrismaClient | undefined;
}
declare const prisma: PrismaClient<import(".prisma/client").Prisma.PrismaClientOptions, never, import("@prisma/client/runtime/library.js").DefaultArgs>;
export declare const habitRepository: HabitRepository;
export declare const dailyRecordRepository: DailyRecordRepository;
export declare const dailySnapshotRepository: DailySnapshotRepository;
export { prisma };
//# sourceMappingURL=database.d.ts.map