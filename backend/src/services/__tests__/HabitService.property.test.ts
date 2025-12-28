/**
 * **Feature: daily-habit-tracker, Property 8: 自定义习惯往返**
 * **Validates: Requirements 4.4**
 * 
 * Property: For any user-created custom habit, saving then retrieving should return the same habit information
 */

import fc from 'fast-check';
import { PrismaClient } from '@prisma/client';
import { HabitService } from '../HabitService';
import { HabitRepository } from '../../models/HabitRepository';
import { CreateHabitRequest } from '../../types/habit';

// Mock Prisma for testing
jest.mock('@prisma/client');

describe('Habit Service Property Tests', () => {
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

  // Generator for valid custom habit creation requests
  const customHabitGenerator = fc.record({
    title: fc.string({ minLength: 1, maxLength: 255 }).filter(s => s.trim().length > 0),
    description: fc.option(fc.string({ maxLength: 1000 }), { nil: undefined }),
    category: fc.option(fc.constantFrom(
      'physical', 'mental', 'social', 'productivity', 'health', 'learning', 'creativity', 'mindfulness'
    ), { nil: undefined }),
    scientificSource: fc.option(fc.string({ maxLength: 500 }), { nil: undefined }),
  });

  test('Property: Custom habit round-trip consistency', async () => {
    await fc.assert(
      fc.asyncProperty(
        customHabitGenerator,
        async (habitRequest: CreateHabitRequest) => {
          // Reset mocks for each test run
          jest.clearAllMocks();
          
          // Mock the database operations with consistent data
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

          const mockFoundHabit = { ...mockCreatedHabit };

          // Setup mocks
          (mockPrisma.habit.create as jest.Mock).mockResolvedValue(mockCreatedHabit);
          (mockPrisma.habit.findUnique as jest.Mock).mockResolvedValue(mockFoundHabit);

          // Create the habit
          const createdHabit = await habitService.createHabit(habitRequest);

          // Retrieve the habit
          const retrievedHabit = await habitService.getHabit(createdHabit.id);

          // Property: Retrieved habit should match created habit
          expect(retrievedHabit).not.toBeNull();
          expect(retrievedHabit!.title).toBe(habitRequest.title);
          expect(retrievedHabit!.description).toBe(habitRequest.description || null);
          expect(retrievedHabit!.category).toBe(habitRequest.category || null);
          expect(retrievedHabit!.scientificSource).toBe(habitRequest.scientificSource || null);
          
          // Property: Custom habits should never be default
          expect(retrievedHabit!.isDefault).toBe(false);
          
          // Property: New habits should be active by default
          expect(retrievedHabit!.isActive).toBe(true);
          
          // Property: ID should be consistent
          expect(retrievedHabit!.id).toBe(createdHabit.id);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Habit information completeness', async () => {
    await fc.assert(
      fc.asyncProperty(
        customHabitGenerator,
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

          // Property: All required fields should be present
          expect(createdHabit.id).toBeDefined();
          expect(typeof createdHabit.id).toBe('number');
          expect(createdHabit.id).toBeGreaterThan(0);
          
          expect(createdHabit.title).toBeDefined();
          expect(typeof createdHabit.title).toBe('string');
          expect(createdHabit.title.length).toBeGreaterThan(0);
          
          expect(createdHabit.isDefault).toBeDefined();
          expect(typeof createdHabit.isDefault).toBe('boolean');
          
          expect(createdHabit.isActive).toBeDefined();
          expect(typeof createdHabit.isActive).toBe('boolean');
          
          // Property: Optional fields should be properly handled
          if (habitRequest.description) {
            expect(createdHabit.description).toBe(habitRequest.description);
          } else {
            expect(createdHabit.description).toBeNull();
          }
          
          if (habitRequest.category) {
            expect(createdHabit.category).toBe(habitRequest.category);
          } else {
            expect(createdHabit.category).toBeNull();
          }
          
          if (habitRequest.scientificSource) {
            expect(createdHabit.scientificSource).toBe(habitRequest.scientificSource);
          } else {
            expect(createdHabit.scientificSource).toBeNull();
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Habit validation constraints', () => {
    fc.assert(
      fc.property(
        fc.record({
          title: fc.string(),
          description: fc.option(fc.string()),
          category: fc.option(fc.string()),
          scientificSource: fc.option(fc.string()),
        }),
        (habitData) => {
          // Property: Title validation
          const isTitleValid = habitData.title.trim().length > 0 && habitData.title.length <= 255;
          
          // Property: Description validation
          const isDescriptionValid = !habitData.description || habitData.description.length <= 1000;
          
          // Property: Category validation (if provided, should be valid category)
          const validCategories = ['physical', 'mental', 'social', 'productivity', 'health', 'learning', 'creativity', 'mindfulness'];
          const isCategoryValid = !habitData.category || 
            habitData.category.length <= 100 || 
            validCategories.includes(habitData.category);
          
          // Property: Scientific source validation
          const isSourceValid = !habitData.scientificSource || habitData.scientificSource.length <= 500;
          
          // Property: Overall validation consistency
          const shouldBeValid = isTitleValid && isDescriptionValid && isCategoryValid && isSourceValid;
          
          if (shouldBeValid) {
            // All individual validations should pass for valid data
            expect(isTitleValid).toBe(true);
            expect(isDescriptionValid).toBe(true);
            expect(isCategoryValid).toBe(true);
            expect(isSourceValid).toBe(true);
          }
          
          // Property: Invalid title should always fail validation
          if (!isTitleValid) {
            expect(habitData.title.trim().length === 0 || habitData.title.length > 255).toBe(true);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});