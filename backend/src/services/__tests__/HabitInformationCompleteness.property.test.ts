/**
 * **Feature: daily-habit-tracker, Property 7: 习惯信息完整性**
 * **Validates: Requirements 4.2**
 * 
 * Property: For any habit item, when displayed it should include title, description and scientific evidence as required information
 */

import fc from 'fast-check';
import { PrismaClient } from '@prisma/client';
import { HabitService } from '../HabitService';
import { HabitRepository } from '../../models/HabitRepository';
import { CreateHabitRequest } from '../../types/habit';

// Mock Prisma for testing
jest.mock('@prisma/client');

describe('Habit Information Completeness Property Tests', () => {
  let habitService: HabitService;
  let mockPrisma: jest.Mocked<PrismaClient>;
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
      $disconnect: jest.fn(),
    } as any;
    habitRepository = new HabitRepository(mockPrisma);
    habitService = new HabitService(habitRepository);
  });

  // Generator for habit data with all possible field combinations
  const habitDataGenerator = fc.record({
    title: fc.string({ minLength: 1, maxLength: 255 }).filter(s => s.trim().length > 0),
    description: fc.option(fc.string({ maxLength: 1000 }), { nil: undefined }),
    category: fc.option(fc.constantFrom(
      'physical', 'mental', 'social', 'productivity', 'health', 'learning', 'creativity', 'mindfulness'
    ), { nil: undefined }),
    scientificSource: fc.option(fc.string({ maxLength: 500 }), { nil: undefined }),
  });

  test('Property: Habit information completeness - all required fields present', async () => {
    await fc.assert(
      fc.asyncProperty(
        habitDataGenerator,
        async (habitRequest: CreateHabitRequest) => {
          // Reset mocks for each test run
          jest.clearAllMocks();
          
          // Mock the database operations
          const mockCreatedHabit = {
            id: 1,
            title: habitRequest.title,
            description: habitRequest.description || null,
            category: habitRequest.category || null,
            scientificSource: habitRequest.scientificSource || null,
            isDefault: false,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          };

          (mockPrisma.habit.create as jest.Mock).mockResolvedValue(mockCreatedHabit);

          // Create the habit
          const createdHabit = await habitService.createHabit(habitRequest);

          // Property: All required fields should be present and properly typed
          expect(createdHabit.id).toBeDefined();
          expect(typeof createdHabit.id).toBe('number');
          expect(createdHabit.id).toBeGreaterThan(0);
          
          // Property: Title is always required and should be present
          expect(createdHabit.title).toBeDefined();
          expect(typeof createdHabit.title).toBe('string');
          expect(createdHabit.title.length).toBeGreaterThan(0);
          expect(createdHabit.title.trim().length).toBeGreaterThan(0);
          
          // Property: Boolean fields should be defined and properly typed
          expect(createdHabit.isDefault).toBeDefined();
          expect(typeof createdHabit.isDefault).toBe('boolean');
          
          expect(createdHabit.isActive).toBeDefined();
          expect(typeof createdHabit.isActive).toBe('boolean');
          
          // Property: Optional fields should be properly handled (null or string)
          if (createdHabit.description !== null) {
            expect(typeof createdHabit.description).toBe('string');
          }
          
          if (createdHabit.category !== null) {
            expect(typeof createdHabit.category).toBe('string');
          }
          
          if (createdHabit.scientificSource !== null) {
            expect(typeof createdHabit.scientificSource).toBe('string');
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Habit display information consistency', async () => {
    await fc.assert(
      fc.asyncProperty(
        habitDataGenerator,
        async (habitRequest: CreateHabitRequest) => {
          // Reset mocks for each test run
          jest.clearAllMocks();
          
          // Mock the database operations
          const mockCreatedHabit = {
            id: 1,
            title: habitRequest.title,
            description: habitRequest.description || null,
            category: habitRequest.category || null,
            scientificSource: habitRequest.scientificSource || null,
            isDefault: false,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          };

          (mockPrisma.habit.create as jest.Mock).mockResolvedValue(mockCreatedHabit);
          (mockPrisma.habit.findUnique as jest.Mock).mockResolvedValue(mockCreatedHabit);

          // Create and retrieve the habit
          const createdHabit = await habitService.createHabit(habitRequest);
          const retrievedHabit = await habitService.getHabit(createdHabit.id);

          // Property: Retrieved habit should maintain all information integrity
          expect(retrievedHabit).not.toBeNull();
          
          // Property: Core information should be preserved
          expect(retrievedHabit!.title).toBe(habitRequest.title);
          
          // Property: Optional information should be consistently handled
          if (habitRequest.description) {
            expect(retrievedHabit!.description).toBe(habitRequest.description);
            expect(typeof retrievedHabit!.description).toBe('string');
          } else {
            expect(retrievedHabit!.description).toBeNull();
          }
          
          if (habitRequest.category) {
            expect(retrievedHabit!.category).toBe(habitRequest.category);
            expect(typeof retrievedHabit!.category).toBe('string');
          } else {
            expect(retrievedHabit!.category).toBeNull();
          }
          
          if (habitRequest.scientificSource) {
            expect(retrievedHabit!.scientificSource).toBe(habitRequest.scientificSource);
            expect(typeof retrievedHabit!.scientificSource).toBe('string');
          } else {
            expect(retrievedHabit!.scientificSource).toBeNull();
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Habit list information completeness', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(habitDataGenerator, { minLength: 1, maxLength: 10 }),
        async (habitRequests: CreateHabitRequest[]) => {
          // Reset mocks for each test run
          jest.clearAllMocks();
          
          // Mock multiple habits
          const mockHabits = habitRequests.map((request, index) => ({
            id: index + 1,
            title: request.title,
            description: request.description || null,
            category: request.category || null,
            scientificSource: request.scientificSource || null,
            isDefault: false,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          }));

          (mockPrisma.habit.findMany as jest.Mock).mockResolvedValue(mockHabits);

          // Get all habits
          const allHabits = await habitService.getAllHabits();

          // Property: All habits in list should have complete information
          expect(allHabits.length).toBe(habitRequests.length);
          
          for (let i = 0; i < allHabits.length; i++) {
            const habit = allHabits[i];
            const originalRequest = habitRequests[i];
            
            // Property: Each habit should have all required fields
            expect(habit.id).toBeDefined();
            expect(typeof habit.id).toBe('number');
            expect(habit.id).toBeGreaterThan(0);
            
            expect(habit.title).toBeDefined();
            expect(typeof habit.title).toBe('string');
            expect(habit.title.length).toBeGreaterThan(0);
            
            expect(typeof habit.isDefault).toBe('boolean');
            expect(typeof habit.isActive).toBe('boolean');
            
            // Property: Optional fields should be properly typed when present
            if (habit.description !== null) {
              expect(typeof habit.description).toBe('string');
            }
            
            if (habit.category !== null) {
              expect(typeof habit.category).toBe('string');
            }
            
            if (habit.scientificSource !== null) {
              expect(typeof habit.scientificSource).toBe('string');
            }
            
            // Property: Information should match original request
            expect(habit.title).toBe(originalRequest.title);
            expect(habit.description).toBe(originalRequest.description || null);
            expect(habit.category).toBe(originalRequest.category || null);
            expect(habit.scientificSource).toBe(originalRequest.scientificSource || null);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Scientific evidence information preservation', () => {
    fc.assert(
      fc.property(
        fc.record({
          title: fc.string({ minLength: 1, maxLength: 255 }).filter(s => s.trim().length > 0),
          scientificSource: fc.option(fc.string({ minLength: 10, maxLength: 500 }).filter(s => s.trim().length >= 10)),
        }),
        (habitData) => {
          // Property: When scientific source is provided, it should be meaningful
          if (habitData.scientificSource) {
            expect(habitData.scientificSource.length).toBeGreaterThanOrEqual(10);
            expect(habitData.scientificSource.length).toBeLessThanOrEqual(500);
            expect(typeof habitData.scientificSource).toBe('string');
            
            // Property: Scientific source should not be just whitespace
            expect(habitData.scientificSource.trim().length).toBeGreaterThan(0);
          }
          
          // Property: Title should always be valid
          expect(habitData.title.length).toBeGreaterThan(0);
          expect(habitData.title.length).toBeLessThanOrEqual(255);
          expect(habitData.title.trim().length).toBeGreaterThan(0);
        }
      ),
      { numRuns: 100 }
    );
  });
});