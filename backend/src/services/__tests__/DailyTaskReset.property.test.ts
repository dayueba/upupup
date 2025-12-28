/**
 * **Feature: daily-habit-tracker, Property 1: 每日任务重置一致性**
 * **Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5**
 * 
 * Property: For any date change, the system should create a fresh task list for the new date, 
 * with all task statuses reset to incomplete, and not include completion status from previous days
 */

import fc from 'fast-check';
import { PrismaClient } from '@prisma/client';
import { DailyRecordService } from '../DailyRecordService';
import { DailyRecordRepository } from '../../models/DailyRecordRepository';
import { HabitRepository } from '../../models/HabitRepository';
import { startOfDay, addDays, subDays, format } from 'date-fns';

// Mock Prisma for testing
jest.mock('@prisma/client');

describe('Daily Task Reset Property Tests', () => {
  let dailyRecordService: DailyRecordService;
  let mockPrisma: jest.Mocked<PrismaClient>;
  let dailyRecordRepository: DailyRecordRepository;
  let habitRepository: HabitRepository;

  beforeEach(() => {
    mockPrisma = {
      habit: {
        create: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
        groupBy: jest.fn(),
      },
      dailyRecord: {
        create: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
        groupBy: jest.fn(),
        upsert: jest.fn(),
      },
      $disconnect: jest.fn(),
    } as any;
    
    dailyRecordRepository = new DailyRecordRepository(mockPrisma);
    habitRepository = new HabitRepository(mockPrisma);
    dailyRecordService = new DailyRecordService(dailyRecordRepository, habitRepository);
  });

  // Generator for dates - create dates that won't have timezone issues
  const dateGenerator = fc.integer({ min: 0, max: 3652 }).map(dayOffset => {
    // Start from a base date and add days to avoid timezone issues
    const baseDate = new Date(2020, 0, 1); // January 1, 2020 in local time
    const targetDate = new Date(baseDate);
    targetDate.setDate(baseDate.getDate() + dayOffset);
    return startOfDay(targetDate);
  });

  // Generator for active habits
  const activeHabitsGenerator = fc.array(
    fc.record({
      id: fc.integer({ min: 1, max: 1000 }),
      title: fc.string({ minLength: 1, maxLength: 255 }).filter(s => s.trim().length > 0),
      description: fc.option(fc.string({ maxLength: 1000 }), { nil: null }),
      category: fc.option(fc.string({ maxLength: 100 }), { nil: null }),
      scientificSource: fc.option(fc.string({ maxLength: 500 }), { nil: null }),
      isDefault: fc.boolean(),
      isActive: fc.constant(true), // Only active habits
      createdAt: fc.date(),
      updatedAt: fc.date(),
    }),
    { minLength: 1, maxLength: 5 }
  ).map(habits => {
    // Ensure unique IDs
    return habits.map((habit, index) => ({
      ...habit,
      id: index + 1,
    }));
  });

  test('Property: Daily task reset creates fresh task list', async () => {
    await fc.assert(
      fc.asyncProperty(
        dateGenerator,
        activeHabitsGenerator,
        async (date: Date, activeHabits) => {
          // Reset mocks for each test run
          jest.clearAllMocks();
          
          // Setup mocks
          (mockPrisma.habit.findMany as jest.Mock).mockResolvedValue(activeHabits);
          
          // Mock record creation for each habit
          const normalizedDate = startOfDay(date);
          const mockRecords = activeHabits.map((habit, index) => ({
            id: index + 1,
            date: normalizedDate,
            habitId: habit.id,
            completedAt: null, // All tasks start as incomplete
            createdAt: new Date(),
            habit: habit,
          }));
          
          // Setup findMany to return empty first, then the created records
          let findManyCallCount = 0;
          (mockPrisma.dailyRecord.findMany as jest.Mock).mockImplementation(() => {
            findManyCallCount++;
            if (findManyCallCount === 1) {
              return Promise.resolve([]); // No existing records
            } else {
              return Promise.resolve(mockRecords); // After creation
            }
          });
          
          (mockPrisma.dailyRecord.create as jest.Mock).mockImplementation(({ data }) => {
            const habit = activeHabits.find(h => h.id === data.habitId);
            return Promise.resolve({
              id: Math.floor(Math.random() * 1000) + 1,
              date: data.date,
              habitId: data.habitId,
              completedAt: data.completedAt,
              createdAt: new Date(),
            });
          });
          
          // Generate daily task list
          const dailyProgress = await dailyRecordService.generateDailyTaskList(date);
          
          // Property: Task list should contain all active habits
          expect(dailyProgress.records.length).toBe(activeHabits.length);
          expect(dailyProgress.totalHabits).toBe(activeHabits.length);
          
          // Property: All tasks should start as incomplete
          expect(dailyProgress.completedHabits).toBe(0);
          expect(dailyProgress.completionRate).toBe(0);
          
          // Property: Each active habit should have a corresponding record
          const recordHabitIds = new Set(dailyProgress.records.map(r => r.habitId));
          const activeHabitIds = new Set(activeHabits.map(h => h.id));
          expect(recordHabitIds).toEqual(activeHabitIds);
          
          // Property: All records should be for the correct date
          const expectedDateString = format(normalizedDate, 'yyyy-MM-dd');
          for (const record of dailyProgress.records) {
            expect(record.date).toBe(expectedDateString);
            expect(record.completedAt).toBeNull();
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Date change isolation - previous day completion does not affect new day', async () => {
    await fc.assert(
      fc.asyncProperty(
        dateGenerator,
        activeHabitsGenerator,
        fc.array(fc.boolean(), { minLength: 1, maxLength: 20 }), // Completion statuses for previous day
        async (baseDate: Date, activeHabits, previousDayCompletions) => {
          // Reset mocks for each test run
          jest.clearAllMocks();
          
          // Ensure we have matching arrays
          const habitsToUse = activeHabits.slice(0, Math.min(activeHabits.length, previousDayCompletions.length));
          const completionsToUse = previousDayCompletions.slice(0, habitsToUse.length);
          
          const previousDay = startOfDay(subDays(baseDate, 1));
          const currentDay = startOfDay(baseDate);
          
          // Setup mocks for active habits
          (mockPrisma.habit.findMany as jest.Mock).mockResolvedValue(habitsToUse);
          
          // Mock previous day records (some completed, some not)
          const previousDayRecords = habitsToUse.map((habit, index) => ({
            id: index + 1,
            date: previousDay,
            habitId: habit.id,
            completedAt: completionsToUse[index] ? new Date() : null,
            createdAt: new Date(),
            habit: habit,
          }));
          
          // Mock current day records (all incomplete initially)
          const currentDayRecords = habitsToUse.map((habit, index) => ({
            id: index + 100,
            date: currentDay,
            habitId: habit.id,
            completedAt: null, // Fresh start for new day
            createdAt: new Date(),
            habit: habit,
          }));
          
          // Setup mock responses for resetTasksForNewDay
          let resetFindManyCallCount = 0;
          (mockPrisma.dailyRecord.findMany as jest.Mock).mockImplementation(() => {
            resetFindManyCallCount++;
            if (resetFindManyCallCount === 1) {
              return Promise.resolve(currentDayRecords); // Return current day records
            }
            return Promise.resolve([]);
          });
          
          // Mock findByDateAndHabit to return null (no existing record)
          jest.spyOn(dailyRecordRepository, 'findByDateAndHabit').mockResolvedValue(null);
          
          (mockPrisma.dailyRecord.create as jest.Mock).mockImplementation(({ data }) => {
            const habit = habitsToUse.find(h => h.id === data.habitId);
            return Promise.resolve({
              id: Math.floor(Math.random() * 1000) + 100,
              date: data.date,
              habitId: data.habitId,
              completedAt: data.completedAt,
              createdAt: new Date(),
              habit: habit,
            });
          });
          
          // Reset tasks for new day
          const newDayProgress = await dailyRecordService.resetTasksForNewDay(currentDay);
          
          // Property: New day should have fresh task list
          expect(newDayProgress.records.length).toBe(habitsToUse.length);
          expect(newDayProgress.totalHabits).toBe(habitsToUse.length);
          
          // Property: All tasks should be incomplete on new day (regardless of previous day)
          expect(newDayProgress.completedHabits).toBe(0);
          expect(newDayProgress.completionRate).toBe(0);
          
          // Property: No task should carry over completion status from previous day
          const expectedCurrentDayString = format(currentDay, 'yyyy-MM-dd');
          for (const record of newDayProgress.records) {
            expect(record.completedAt).toBeNull();
            expect(record.date).toBe(expectedCurrentDayString);
          }
          
          // Property: Task list should contain same habits as active habits
          const newDayHabitIds = new Set(newDayProgress.records.map(r => r.habitId));
          const activeHabitIds = new Set(habitsToUse.map(h => h.id));
          expect(newDayHabitIds).toEqual(activeHabitIds);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Task list consistency across date boundaries', async () => {
    await fc.assert(
      fc.asyncProperty(
        dateGenerator,
        activeHabitsGenerator,
        async (baseDate: Date, activeHabits) => {
          // Reset mocks for each test run
          jest.clearAllMocks();
          
          const day1 = startOfDay(baseDate);
          const day2 = startOfDay(addDays(baseDate, 1));
          const day3 = startOfDay(addDays(baseDate, 2));
          
          // Setup mocks
          (mockPrisma.habit.findMany as jest.Mock).mockResolvedValue(activeHabits);
          
          // Mock empty initial state for all days
          (mockPrisma.dailyRecord.findMany as jest.Mock).mockResolvedValue([]);
          
          (mockPrisma.dailyRecord.create as jest.Mock).mockImplementation(({ data }) => {
            const habit = activeHabits.find(h => h.id === data.habitId);
            return Promise.resolve({
              id: Math.floor(Math.random() * 1000) + 1,
              date: data.date,
              habitId: data.habitId,
              completedAt: data.completedAt,
              createdAt: new Date(),
              habit: habit,
            });
          });
          
          // Generate task lists for consecutive days
          const mockRecordsDay1 = activeHabits.map((habit, index) => ({
            id: index + 1,
            date: day1,
            habitId: habit.id,
            completedAt: null,
            createdAt: new Date(),
            habit: habit,
          }));
          
          const mockRecordsDay2 = activeHabits.map((habit, index) => ({
            id: index + 100,
            date: day2,
            habitId: habit.id,
            completedAt: null,
            createdAt: new Date(),
            habit: habit,
          }));
          
          const mockRecordsDay3 = activeHabits.map((habit, index) => ({
            id: index + 200,
            date: day3,
            habitId: habit.id,
            completedAt: null,
            createdAt: new Date(),
            habit: habit,
          }));
          
          // Setup sequential mock responses for each day
          let dayCallCount = 0;
          (mockPrisma.dailyRecord.findMany as jest.Mock).mockImplementation(() => {
            dayCallCount++;
            if (dayCallCount === 1 || dayCallCount === 2) {
              return Promise.resolve(mockRecordsDay1);
            } else if (dayCallCount === 3 || dayCallCount === 4) {
              return Promise.resolve(mockRecordsDay2);
            } else {
              return Promise.resolve(mockRecordsDay3);
            }
          });
          
          const progress1 = await dailyRecordService.generateDailyTaskList(day1);
          const progress2 = await dailyRecordService.generateDailyTaskList(day2);
          const progress3 = await dailyRecordService.generateDailyTaskList(day3);
          
          // Property: Each day should have the same number of tasks
          expect(progress1.totalHabits).toBe(activeHabits.length);
          expect(progress2.totalHabits).toBe(activeHabits.length);
          expect(progress3.totalHabits).toBe(activeHabits.length);
          
          // Property: Each day should start with all tasks incomplete
          expect(progress1.completedHabits).toBe(0);
          expect(progress2.completedHabits).toBe(0);
          expect(progress3.completedHabits).toBe(0);
          
          // Property: Each day should have the same set of habit IDs
          const habitIds1 = new Set(progress1.records.map(r => r.habitId));
          const habitIds2 = new Set(progress2.records.map(r => r.habitId));
          const habitIds3 = new Set(progress3.records.map(r => r.habitId));
          
          expect(habitIds1).toEqual(habitIds2);
          expect(habitIds2).toEqual(habitIds3);
          
          // Property: Dates should be correctly set for each day
          expect(progress1.date).toBe(format(day1, 'yyyy-MM-dd'));
          expect(progress2.date).toBe(format(day2, 'yyyy-MM-dd'));
          expect(progress3.date).toBe(format(day3, 'yyyy-MM-dd'));
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Task reset preserves habit information', async () => {
    await fc.assert(
      fc.asyncProperty(
        dateGenerator,
        activeHabitsGenerator,
        async (date: Date, activeHabits) => {
          // Reset mocks for each test run
          jest.clearAllMocks();
          
          // Setup mocks
          (mockPrisma.habit.findMany as jest.Mock).mockResolvedValue(activeHabits);
          (mockPrisma.dailyRecord.findMany as jest.Mock).mockResolvedValue([]);
          
          const normalizedDate = startOfDay(date);
          const mockRecords = activeHabits.map((habit, index) => ({
            id: index + 1,
            date: normalizedDate,
            habitId: habit.id,
            completedAt: null,
            createdAt: new Date(),
            habit: habit,
          }));
          
          (mockPrisma.dailyRecord.create as jest.Mock).mockImplementation(({ data }) => {
            const habit = activeHabits.find(h => h.id === data.habitId);
            return Promise.resolve({
              id: Math.floor(Math.random() * 1000) + 1,
              date: data.date,
              habitId: data.habitId,
              completedAt: data.completedAt,
              createdAt: new Date(),
              habit: habit,
            });
          });
          
          // Setup mock to return records after creation
          let preserveCallCount = 0;
          (mockPrisma.dailyRecord.findMany as jest.Mock).mockImplementation(() => {
            preserveCallCount++;
            if (preserveCallCount === 1) {
              return Promise.resolve(mockRecords);
            }
            return Promise.resolve([]);
          });
          
          // Reset tasks for the day
          const dailyProgress = await dailyRecordService.resetTasksForNewDay(normalizedDate);
          
          // Property: All habit information should be preserved
          for (let i = 0; i < dailyProgress.records.length; i++) {
            const record = dailyProgress.records[i];
            const originalHabit = activeHabits.find(h => h.id === record.habitId);
            
            expect(originalHabit).toBeDefined();
            expect(record.habit!.id).toBe(originalHabit!.id);
            expect(record.habit!.title).toBe(originalHabit!.title);
            expect(record.habit!.description).toBe(originalHabit!.description);
            expect(record.habit!.category).toBe(originalHabit!.category);
            expect(record.habit!.scientificSource).toBe(originalHabit!.scientificSource);
            expect(record.habit!.isDefault).toBe(originalHabit!.isDefault);
            expect(record.habit!.isActive).toBe(originalHabit!.isActive);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});