import * as fc from 'fast-check';
import { HabitService } from '../HabitService';
import { HabitRepository } from '../../models/HabitRepository';
import { DailyRecordService } from '../DailyRecordService';
import { DailyRecordRepository } from '../../models/DailyRecordRepository';
import { CreateHabitData, UpdateHabitRequest } from '../../types/habit';
import { PrismaClient } from '@prisma/client';

// Mock Prisma for testing
jest.mock('@prisma/client');

/**
 * **Feature: daily-habit-tracker, Property 9: 习惯状态管理一致性**
 * **验证需求: Requirements 4.5**
 * 
 * 对于任何习惯项目，启用/禁用状态的变更应当立即反映在用户的每日任务列表中
 */

describe('Property 9: Habit Status Management Consistency', () => {
  let mockPrisma: jest.Mocked<PrismaClient>;
  let habitRepository: HabitRepository;
  let habitService: HabitService;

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
    habitService = new HabitService(habitRepository);
  });

  // Generator for habit data
  const habitDataArb = fc.record({
    title: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
    description: fc.option(fc.string({ maxLength: 500 })),
    category: fc.option(fc.constantFrom('physical', 'mental', 'social', 'productivity', 'health')),
    scientificSource: fc.option(fc.string({ maxLength: 200 })),
    isDefault: fc.constant(false),
    isActive: fc.boolean(),
  });

  it('should maintain consistency between habit status and active habits query', async () => {
    await fc.assert(
      fc.asyncProperty(
        habitDataArb,
        async (habitData: CreateHabitData) => {
          // Reset mocks for each test run
          jest.clearAllMocks();

          const habitId = 1;
          let mockHabitActive = habitData.isActive;
          const mockHabit = {
            id: habitId,
            title: habitData.title,
            description: habitData.description || null,
            category: habitData.category || null,
            scientificSource: habitData.scientificSource || null,
            isDefault: false,
            isActive: mockHabitActive,
            createdAt: new Date(),
            updatedAt: new Date(),
          };

          // Mock habit creation - always create as active initially
          (mockPrisma.habit.create as jest.Mock).mockResolvedValue({ ...mockHabit, isActive: true });
          
          // Mock habit lookup
          (mockPrisma.habit.findUnique as jest.Mock).mockImplementation(() => {
            return Promise.resolve({ ...mockHabit, isActive: mockHabitActive });
          });
          
          (mockPrisma.habit.count as jest.Mock).mockResolvedValue(1);
          
          // Mock habit update
          (mockPrisma.habit.update as jest.Mock).mockImplementation((args) => {
            if (args.data.isActive !== undefined) {
              mockHabitActive = args.data.isActive;
            }
            return Promise.resolve({ ...mockHabit, isActive: mockHabitActive });
          });

          // Mock findMany for active habits - this is the key method
          (mockPrisma.habit.findMany as jest.Mock).mockImplementation((args) => {
            if (args?.where?.isActive === true) {
              // Return habit only if it's currently active
              return Promise.resolve(mockHabitActive ? [{ ...mockHabit, isActive: mockHabitActive }] : []);
            }
            return Promise.resolve([{ ...mockHabit, isActive: mockHabitActive }]);
          });

          // Create a habit (always starts as active)
          const createdHabit = await habitService.createHabit({
            title: habitData.title,
            description: habitData.description || undefined,
            category: habitData.category || undefined,
            scientificSource: habitData.scientificSource || undefined,
          });

          // Set the desired initial status
          await habitService.updateHabit(createdHabit.id, { isActive: habitData.isActive });
          const initialStatus = habitData.isActive;

          // Get active habits
          const activeHabits = await habitRepository.findActive();
          const habitInActiveList = activeHabits.some(habit => habit.id === createdHabit.id);
          
          // Property: Habit should be in active list if and only if it's active
          expect(habitInActiveList).toBe(initialStatus);

          // Toggle the habit status
          const toggledHabit = await habitService.toggleHabitStatus(createdHabit.id);
          const newStatus = toggledHabit.isActive;

          // Get active habits after status change
          const updatedActiveHabits = await habitRepository.findActive();
          const habitInUpdatedActiveList = updatedActiveHabits.some(habit => habit.id === createdHabit.id);

          // Property: Status change should immediately reflect in active habits list
          expect(habitInUpdatedActiveList).toBe(newStatus);

          // Verify the status actually changed
          expect(newStatus).toBe(!initialStatus);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should ensure habit activation immediately includes it in active habits list', async () => {
    await fc.assert(
      fc.asyncProperty(
        habitDataArb,
        async (habitData: CreateHabitData) => {
          // Reset mocks for each test run
          jest.clearAllMocks();

          const habitId = 1;
          let mockHabitActive = false; // Start inactive
          const mockHabit = {
            id: habitId,
            title: habitData.title,
            description: habitData.description || null,
            category: habitData.category || null,
            scientificSource: habitData.scientificSource || null,
            isDefault: false,
            isActive: mockHabitActive,
            createdAt: new Date(),
            updatedAt: new Date(),
          };

          // Mock habit creation - create as active initially
          (mockPrisma.habit.create as jest.Mock).mockResolvedValue({ ...mockHabit, isActive: true });
          
          // Mock habit lookup
          (mockPrisma.habit.findUnique as jest.Mock).mockImplementation(() => {
            return Promise.resolve({ ...mockHabit, isActive: mockHabitActive });
          });
          
          (mockPrisma.habit.count as jest.Mock).mockResolvedValue(1);
          
          // Mock habit update
          (mockPrisma.habit.update as jest.Mock).mockImplementation((args) => {
            if (args.data.isActive !== undefined) {
              mockHabitActive = args.data.isActive;
            }
            return Promise.resolve({ ...mockHabit, isActive: mockHabitActive });
          });

          // Mock findMany for active habits
          (mockPrisma.habit.findMany as jest.Mock).mockImplementation((args) => {
            if (args?.where?.isActive === true) {
              return Promise.resolve(mockHabitActive ? [{ ...mockHabit, isActive: mockHabitActive }] : []);
            }
            return Promise.resolve([{ ...mockHabit, isActive: mockHabitActive }]);
          });

          // Create a habit (starts as active)
          const createdHabit = await habitService.createHabit({
            title: habitData.title,
            description: habitData.description || undefined,
            category: habitData.category || undefined,
            scientificSource: habitData.scientificSource || undefined,
          });

          // Make it inactive
          await habitService.updateHabit(createdHabit.id, { isActive: false });

          // Get active habits (should not include the habit)
          const initialActiveHabits = await habitRepository.findActive();
          const habitInInitialList = initialActiveHabits.some(habit => habit.id === createdHabit.id);
          expect(habitInInitialList).toBe(false);

          // Activate the habit
          await habitService.updateHabit(createdHabit.id, { isActive: true });

          // Get active habits (should now include the habit)
          const updatedActiveHabits = await habitRepository.findActive();
          const habitInUpdatedList = updatedActiveHabits.some(habit => habit.id === createdHabit.id);

          // Property: Activating a habit should immediately include it in active habits list
          expect(habitInUpdatedList).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });


});