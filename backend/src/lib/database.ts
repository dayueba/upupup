import { PrismaClient } from '@prisma/client';
import { HabitRepository, DailyRecordRepository, DailySnapshotRepository } from '../models/index.js';

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

// Prevent multiple instances of Prisma Client in development
const prisma = globalThis.__prisma || new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

if (process.env.NODE_ENV === 'development') {
  globalThis.__prisma = prisma;
}

// Repository instances
export const habitRepository = new HabitRepository(prisma);
export const dailyRecordRepository = new DailyRecordRepository(prisma);
export const dailySnapshotRepository = new DailySnapshotRepository(prisma);

export { prisma };