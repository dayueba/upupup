/**
 * **Feature: daily-habit-tracker, Property 2: 完成状态切换往返**
 * **Validates: Requirements 2.1, 2.2**
 * 
 * Property: For any habit item, clicking twice consecutively should return the completion status 
 * to its initial state (incomplete → complete → incomplete)
 */

import fc from 'fast-check';
import { PrismaClient } from '@prisma/client';
import { DailyRecordService } from '../DailyRecordService';
import { DailyRecordRepository } from '../../models/DailyRecordRepository';
import { HabitRepository } from '../../models/HabitRepository';
import { startOfDay, format } from 'date-fns';

// Mock Prisma for testing
jest.mock('@prisma/client');

describe('Completion Toggle Property Tests', () => {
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

  // Generator for dates
  const dateGenerator = fc.integer({ min: 0, max: 3652 }).map(dayOffset => {
    const baseDate = new Date(2020, 0, 1);
    const targetDate = new Date(baseDate);
    targetDate.setDate(baseDate.getDate() + dayOffset);
    return startOfDay(targetDate);
  });

  // Generator for active habits
  const activeHabitGenerator = fc.record({
    id: fc.integer({ min: 1, max: 1000 }),
    title: fc.string({ minLength: 1, maxLength: 255 }).filter(s => s.trim().length > 0),
    description: fc.option(fc.string({ maxLength: 1000 }), { nil: null }),
    category: fc.option(fc.string({ maxLength: 100 }), { nil: null }),
    scientificSource: fc.option(fc.string({ maxLength: 500 }), { nil: null }),
    isDefault: fc.boolean(),
    isActive: fc.constant(true), // Only active habits
    createdAt: fc.date(),
    updatedAt: fc.date(),
  });

  test('Property: Double toggle returns to initial state', async () => {
    await fc.assert(
      fc.asyncProperty(
        dateGenerator,
        activeHabitGenerator,
        async (date: Date, habit) => {
          // Reset mocks for each test run
          jest.clearAllMocks();
          
          const normalizedDate = startOfDay(date);
          
          // Mock habit repository methods
          jest.spyOn(habitRepository, 'findById').mockResolvedValue(habit);
          
          // Track the current state of the record
          let currentRecord: any = null;
          
          // Mock findByDateAndHabit to return the current record state
          jest.spyOn(dailyRecordRepository, 'findByDateAndHabit').mockImplementation(() => {
            return Promise.resolve(currentRecord);
          });
          
          // Mock upsert to simulate the database update and track state changes
          jest.spyOn(dailyRecordRepository, 'upsert').mockImplementation((date, habitId, completedAt) => {
            // Create the new record state
            const newRecord = {
              id: 1,
              date: normalizedDate,
              habitId: habit.id,
              completedAt: completedAt, // This will be Date or null
              createdAt: new Date(),
            };
            
            // Update the current record for the next call BEFORE returning
            currentRecord = newRecord;
            
            return Promise.resolve(newRecord);
          });
          
          // First toggle: incomplete → complete
          const firstToggle = await dailyRecordService.toggleHabitCompletion(normalizedDate, habit.id);
          
          // Second toggle: complete → incomplete  
          const secondToggle = await dailyRecordService.toggleHabitCompletion(normalizedDate, habit.id);
          
          // Property: First toggle should change from null to a timestamp
          expect(firstToggle.completedAt).not.toBeNull();
          expect(typeof firstToggle.completedAt).toBe('string');
          
          // Property: Second toggle should change back to null
          expect(secondToggle.completedAt).toBeNull();
          
          // Property: The two results should be different
          expect(firstToggle.completedAt).not.toBe(secondToggle.completedAt);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Toggle preserves habit information', async () => {
    await fc.assert(
      fc.asyncProperty(
        dateGenerator,
        activeHabitGenerator,
        async (date: Date, habit) => {
          // Reset mocks for each test run
          jest.clearAllMocks();
          
          const normalizedDate = startOfDay(date);
          
          // Mock habit repository methods
          jest.spyOn(habitRepository, 'findById').mockResolvedValue(habit);
          
          // Mock record state
          let recordState: any = null;
          
          jest.spyOn(dailyRecordRepository, 'findByDateAndHabit').mockResolvedValue(recordState);
          
          jest.spyOn(dailyRecordRepository, 'upsert').mockImplementation((date, habitId, completedAt) => {
            recordState = {
              id: 1,
              date: normalizedDate,
              habitId: habit.id,
              completedAt: completedAt,
              createdAt: new Date(),
            };
            return Promise.resolve(recordState);
          });
          
          // Toggle completion
          const result = await dailyRecordService.toggleHabitCompletion(normalizedDate, habit.id);
          
          // Property: Habit information should be preserved
          expect(result.habit!.id).toBe(habit.id);
          expect(result.habit!.title).toBe(habit.title);
          expect(result.habit!.description).toBe(habit.description);
          expect(result.habit!.category).toBe(habit.category);
          expect(result.habit!.scientificSource).toBe(habit.scientificSource);
          expect(result.habit!.isDefault).toBe(habit.isDefault);
          expect(result.habit!.isActive).toBe(habit.isActive);
          
          // Property: Record should have correct date and habit ID
          expect(result.habitId).toBe(habit.id);
          expect(result.date).toBe(format(normalizedDate, 'yyyy-MM-dd'));
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Toggle from incomplete to complete sets timestamp', async () => {
    await fc.assert(
      fc.asyncProperty(
        dateGenerator,
        activeHabitGenerator,
        async (date: Date, habit) => {
          // Reset mocks for each test run
          jest.clearAllMocks();
          
          const normalizedDate = startOfDay(date);
          
          // Mock habit repository methods
          jest.spyOn(habitRepository, 'findById').mockResolvedValue(habit);
          
          // Mock initial incomplete state (no existing record)
          jest.spyOn(dailyRecordRepository, 'findByDateAndHabit').mockResolvedValue(null);
          
          jest.spyOn(dailyRecordRepository, 'upsert').mockImplementation((date, habitId, completedAt) => {
            const recordState = {
              id: 1,
              date: normalizedDate,
              habitId: habit.id,
              completedAt: completedAt,
              createdAt: new Date(),
            };
            return Promise.resolve(recordState);
          });
          
          // Toggle from incomplete to complete
          const result = await dailyRecordService.toggleHabitCompletion(normalizedDate, habit.id);
          
          // Property: Completion should set a timestamp (ISO string)
          expect(result.completedAt).not.toBeNull();
          expect(result.completedAt).toBeDefined();
          expect(typeof result.completedAt).toBe('string');
          
          // Property: Timestamp should be a valid ISO string
          if (result.completedAt) {
            expect(() => new Date(result.completedAt!)).not.toThrow();
            // Should be a valid ISO string format
            expect(result.completedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Toggle from complete to incomplete clears timestamp', async () => {
    await fc.assert(
      fc.asyncProperty(
        dateGenerator,
        activeHabitGenerator,
        async (date: Date, habit) => {
          // Reset mocks for each test run
          jest.clearAllMocks();
          
          const normalizedDate = startOfDay(date);
          
          // Mock habit repository methods
          jest.spyOn(habitRepository, 'findById').mockResolvedValue(habit);
          
          // Mock initial complete state
          const initialRecord = {
            id: 1,
            date: normalizedDate,
            habitId: habit.id,
            completedAt: new Date(), // Initially complete
            createdAt: new Date(),
          };
          
          jest.spyOn(dailyRecordRepository, 'findByDateAndHabit').mockResolvedValue(initialRecord);
          
          jest.spyOn(dailyRecordRepository, 'upsert').mockImplementation((date, habitId, completedAt) => {
            const recordState = {
              id: 1,
              date: normalizedDate,
              habitId: habit.id,
              completedAt: completedAt,
              createdAt: new Date(),
            };
            return Promise.resolve(recordState);
          });
          
          // Toggle from complete to incomplete
          const result = await dailyRecordService.toggleHabitCompletion(normalizedDate, habit.id);
          
          // Property: Completion should be cleared
          expect(result.completedAt).toBeNull();
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Toggle only works with active habits', async () => {
    await fc.assert(
      fc.asyncProperty(
        dateGenerator,
        fc.record({
          id: fc.integer({ min: 1, max: 1000 }),
          title: fc.string({ minLength: 1, maxLength: 255 }).filter(s => s.trim().length > 0),
          description: fc.option(fc.string({ maxLength: 1000 }), { nil: null }),
          category: fc.option(fc.string({ maxLength: 100 }), { nil: null }),
          scientificSource: fc.option(fc.string({ maxLength: 500 }), { nil: null }),
          isDefault: fc.boolean(),
          isActive: fc.constant(false), // Inactive habit
          createdAt: fc.date(),
          updatedAt: fc.date(),
        }),
        async (date: Date, inactiveHabit) => {
          // Reset mocks for each test run
          jest.clearAllMocks();
          
          const normalizedDate = startOfDay(date);
          
          // Mock habit repository methods
          jest.spyOn(habitRepository, 'findById').mockResolvedValue(inactiveHabit);
          
          // Property: Toggle should throw error for inactive habits
          await expect(
            dailyRecordService.toggleHabitCompletion(normalizedDate, inactiveHabit.id)
          ).rejects.toThrow(`Habit with id ${inactiveHabit.id} is not active`);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Toggle with non-existent habit throws error', async () => {
    await fc.assert(
      fc.asyncProperty(
        dateGenerator,
        fc.integer({ min: 1, max: 1000 }),
        async (date: Date, nonExistentHabitId) => {
          // Reset mocks for each test run
          jest.clearAllMocks();
          
          const normalizedDate = startOfDay(date);
          
          // Mock habit repository methods
          jest.spyOn(habitRepository, 'findById').mockResolvedValue(null);
          
          // Property: Toggle should throw error for non-existent habits
          await expect(
            dailyRecordService.toggleHabitCompletion(normalizedDate, nonExistentHabitId)
          ).rejects.toThrow(`Habit with id ${nonExistentHabitId} not found`);
        }
      ),
      { numRuns: 100 }
    );
  });
});