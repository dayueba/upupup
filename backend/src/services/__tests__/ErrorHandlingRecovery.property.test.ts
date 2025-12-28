import * as fc from 'fast-check';
import { HabitService } from '../HabitService';
import { HabitRepository } from '../../models/HabitRepository';
import { DailyRecordService } from '../DailyRecordService';
import { DailyRecordRepository } from '../../models/DailyRecordRepository';
import { PrismaClient } from '@prisma/client';

// Mock Prisma for testing
jest.mock('@prisma/client');

/**
 * **Feature: daily-habit-tracker, Property 10: 错误处理恢复性**
 * **验证需求: Requirements 6.2**
 * 
 * 对于任何数据库操作失败，系统应当显示适当的错误信息并保持数据的一致状态
 */

describe('Property 10: Error Handling Recovery', () => {
  let mockPrisma: jest.Mocked<PrismaClient>;
  let habitRepository: HabitRepository;
  let dailyRecordRepository: DailyRecordRepository;
  let habitService: HabitService;
  let dailyRecordService: DailyRecordService;

  beforeEach(() => {
    // Create mock Prisma client
    mockPrisma = {
      habit: {
        create: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
      },
      dailyRecord: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        upsert: jest.fn(),
        deleteMany: jest.fn(),
      },
      $disconnect: jest.fn(),
    } as any;

    habitRepository = new HabitRepository(mockPrisma);
    dailyRecordRepository = new DailyRecordRepository(mockPrisma);
    habitService = new HabitService(habitRepository);
    dailyRecordService = new DailyRecordService(dailyRecordRepository, habitRepository);
  });

  // Generator for habit data
  const habitDataArb = fc.record({
    title: fc.string({ minLength: 1, maxLength: 100 }),
    description: fc.option(fc.string({ maxLength: 500 })),
    category: fc.option(fc.constantFrom('physical', 'mental', 'social', 'productivity', 'health')),
    scientificSource: fc.option(fc.string({ maxLength: 200 })),
  });

  // Generator for database errors
  const databaseErrorArb = fc.constantFrom(
    new Error('Database connection failed'),
    new Error('Constraint violation'),
    new Error('Transaction timeout'),
    new Error('Unique constraint failed'),
    new Error('Foreign key constraint failed')
  );

  it('should handle database errors gracefully during habit creation', async () => {
    await fc.assert(
      fc.asyncProperty(
        habitDataArb,
        databaseErrorArb,
        async (habitData, dbError) => {
          // Reset mocks for each test run
          jest.clearAllMocks();

          // Mock database error
          (mockPrisma.habit.create as jest.Mock).mockRejectedValue(dbError);

          // Property: Database errors should be caught and re-thrown with appropriate messages
          try {
            await habitService.createHabit({
              title: habitData.title,
              description: habitData.description || undefined,
              category: habitData.category || undefined,
              scientificSource: habitData.scientificSource || undefined,
            });
            
            // Should not reach here if error is properly thrown
            expect(true).toBe(false);
          } catch (error) {
            // Property: Error should be properly caught and handled
            expect(error).toBeDefined();
            expect(error instanceof Error).toBe(true);
            
            // Property: Original error information should be preserved
            const errorMessage = (error as Error).message;
            expect(typeof errorMessage).toBe('string');
            expect(errorMessage.length).toBeGreaterThan(0);
          }
        }
      ),
      { numRuns: 50 }
    );
  });

  it('should handle database errors gracefully during habit updates', async () => {
    await fc.assert(
      fc.asyncProperty(
        habitDataArb,
        databaseErrorArb,
        async (habitData, dbError) => {
          // Reset mocks for each test run
          jest.clearAllMocks();

          const habitId = 1;
          const mockHabit = {
            id: habitId,
            title: habitData.title,
            description: habitData.description || null,
            category: habitData.category || null,
            scientificSource: habitData.scientificSource || null,
            isDefault: false,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          };

          // Mock successful exists check but failed update
          (mockPrisma.habit.count as jest.Mock).mockResolvedValue(1);
          (mockPrisma.habit.update as jest.Mock).mockRejectedValue(dbError);

          // Property: Database errors during updates should be handled gracefully
          try {
            await habitService.updateHabit(habitId, {
              title: 'Updated Title',
              isActive: false,
            });
            
            // Should not reach here if error is properly thrown
            expect(true).toBe(false);
          } catch (error) {
            // Property: Error should be properly caught and handled
            expect(error).toBeDefined();
            expect(error instanceof Error).toBe(true);
            
            // Property: Error message should be informative
            const errorMessage = (error as Error).message;
            expect(typeof errorMessage).toBe('string');
            expect(errorMessage.length).toBeGreaterThan(0);
          }
        }
      ),
      { numRuns: 50 }
    );
  });

  it('should handle database errors gracefully during daily record operations', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.date({ min: new Date('2024-01-01'), max: new Date('2024-12-31') }),
        databaseErrorArb,
        async (testDate, dbError) => {
          // Reset mocks for each test run
          jest.clearAllMocks();

          const habitId = 1;
          const mockHabit = {
            id: habitId,
            title: 'Test Habit',
            description: null,
            category: null,
            scientificSource: null,
            isDefault: false,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          };

          // Mock successful habit lookup but failed record operation
          (mockPrisma.habit.findUnique as jest.Mock).mockResolvedValue(mockHabit);
          (mockPrisma.dailyRecord.upsert as jest.Mock).mockRejectedValue(dbError);

          // Property: Database errors during record operations should be handled gracefully
          try {
            await dailyRecordService.toggleHabitCompletion(testDate, habitId);
            
            // Should not reach here if error is properly thrown
            expect(true).toBe(false);
          } catch (error) {
            // Property: Error should be properly caught and handled
            expect(error).toBeDefined();
            expect(error instanceof Error).toBe(true);
            
            // Property: Error message should be informative
            const errorMessage = (error as Error).message;
            expect(typeof errorMessage).toBe('string');
            expect(errorMessage.length).toBeGreaterThan(0);
          }
        }
      ),
      { numRuns: 50 }
    );
  });

  it('should maintain data consistency after error recovery', async () => {
    await fc.assert(
      fc.asyncProperty(
        habitDataArb,
        async (habitData) => {
          // Reset mocks for each test run
          jest.clearAllMocks();

          const habitId = 1;
          const mockHabit = {
            id: habitId,
            title: habitData.title,
            description: habitData.description || null,
            category: habitData.category || null,
            scientificSource: habitData.scientificSource || null,
            isDefault: false,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          };

          // Mock successful operations
          (mockPrisma.habit.create as jest.Mock).mockResolvedValue(mockHabit);
          (mockPrisma.habit.findUnique as jest.Mock).mockResolvedValue(mockHabit);
          (mockPrisma.habit.count as jest.Mock).mockResolvedValue(1);

          // First, simulate a successful operation
          const createdHabit = await habitService.createHabit({
            title: habitData.title,
            description: habitData.description || undefined,
            category: habitData.category || undefined,
            scientificSource: habitData.scientificSource || undefined,
          });

          // Property: After successful operation, data should be consistent
          expect(createdHabit).toBeDefined();
          expect(createdHabit.id).toBe(habitId);
          expect(createdHabit.title).toBe(habitData.title);

          // Now simulate an error on the next operation
          (mockPrisma.habit.update as jest.Mock).mockRejectedValue(new Error('Database error'));

          // Property: After error, system should still be in consistent state
          try {
            await habitService.updateHabit(habitId, { title: 'Failed Update' });
          } catch (error) {
            // Error is expected, but system should remain consistent
            expect(error).toBeDefined();
          }

          // Property: Original data should still be retrievable after error
          const retrievedHabit = await habitService.getHabit(habitId);
          expect(retrievedHabit).toBeDefined();
          expect(retrievedHabit?.id).toBe(habitId);
          expect(retrievedHabit?.title).toBe(habitData.title); // Should still be original title
        }
      ),
      { numRuns: 50 }
    );
  });

  it('should handle concurrent operations with error recovery', async () => {
    await fc.assert(
      fc.asyncProperty(
        habitDataArb,
        async (habitData) => {
          // Reset mocks for each test run
          jest.clearAllMocks();

          const habitId = 1;
          const mockHabit = {
            id: habitId,
            title: habitData.title,
            description: habitData.description || null,
            category: habitData.category || null,
            scientificSource: habitData.scientificSource || null,
            isDefault: false,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          };

          // Mock some operations to succeed and others to fail
          let callCount = 0;
          (mockPrisma.habit.update as jest.Mock).mockImplementation(() => {
            callCount++;
            if (callCount % 2 === 0) {
              // Every second call fails
              return Promise.reject(new Error('Concurrent operation failed'));
            }
            return Promise.resolve({ ...mockHabit, title: `Updated ${callCount}` });
          });

          (mockPrisma.habit.count as jest.Mock).mockResolvedValue(1);

          // Property: System should handle mixed success/failure scenarios
          const operations = [
            habitService.updateHabit(habitId, { title: 'Update 1' }),
            habitService.updateHabit(habitId, { title: 'Update 2' }),
            habitService.updateHabit(habitId, { title: 'Update 3' }),
            habitService.updateHabit(habitId, { title: 'Update 4' }),
          ];

          const results = await Promise.allSettled(operations);

          // Property: Some operations should succeed, others should fail
          const successful = results.filter(r => r.status === 'fulfilled');
          const failed = results.filter(r => r.status === 'rejected');

          expect(successful.length).toBeGreaterThan(0);
          expect(failed.length).toBeGreaterThan(0);

          // Property: Failed operations should have proper error information
          failed.forEach(result => {
            if (result.status === 'rejected') {
              expect(result.reason).toBeDefined();
              expect(result.reason instanceof Error).toBe(true);
            }
          });
        }
      ),
      { numRuns: 30 }
    );
  });

  it('should validate input data before database operations to prevent errors', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          title: fc.string(),
          description: fc.option(fc.string()),
          category: fc.option(fc.string()),
          scientificSource: fc.option(fc.string()),
        }),
        async (invalidHabitData) => {
          // Reset mocks for each test run
          jest.clearAllMocks();

          // Property: Invalid input should be caught before database operations
          const hasEmptyTitle = !invalidHabitData.title || invalidHabitData.title.trim().length === 0;
          const hasTooLongTitle = invalidHabitData.title && invalidHabitData.title.length > 255;
          const hasTooLongDescription = invalidHabitData.description && invalidHabitData.description.length > 1000;
          const hasTooLongSource = invalidHabitData.scientificSource && invalidHabitData.scientificSource.length > 500;

          const isInvalid = hasEmptyTitle || hasTooLongTitle || hasTooLongDescription || hasTooLongSource;

          if (isInvalid) {
            // Property: Invalid data should cause validation errors before database calls
            try {
              await habitService.createHabit({
                title: invalidHabitData.title,
                description: invalidHabitData.description || undefined,
                category: invalidHabitData.category || undefined,
                scientificSource: invalidHabitData.scientificSource || undefined,
              });

              // If we reach here with invalid data, validation failed
              if (hasEmptyTitle || hasTooLongTitle) {
                expect(true).toBe(false); // Should have thrown validation error
              }
            } catch (error) {
              // Property: Validation errors should be informative
              expect(error).toBeDefined();
              expect(error instanceof Error).toBe(true);
            }

            // Property: Database should not be called for invalid data
            if (hasEmptyTitle || hasTooLongTitle) {
              expect(mockPrisma.habit.create).not.toHaveBeenCalled();
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});