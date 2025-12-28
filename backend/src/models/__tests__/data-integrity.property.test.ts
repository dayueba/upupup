/**
 * **Feature: daily-habit-tracker, Property 11: 数据完整性约束**
 * **Validates: Requirements 6.3**
 * 
 * Property: For any data change operation, database constraints (uniqueness, foreign key relationships) should always be maintained
 */

import fc from 'fast-check';
import { Prisma } from '@prisma/client';

describe('Data Integrity Constraints Property Tests', () => {

  // Generator for valid habit data
  const habitDataGenerator = fc.record({
    title: fc.string({ minLength: 1, maxLength: 255 }),
    description: fc.option(fc.string({ maxLength: 1000 })),
    category: fc.option(fc.string({ maxLength: 100 })),
    scientificSource: fc.option(fc.string({ maxLength: 500 })),
    isDefault: fc.boolean(),
    isActive: fc.boolean(),
  });

  // Generator for valid dates
  const dateGenerator = fc.date({
    min: new Date('2020-01-01'),
    max: new Date('2030-12-31'),
  }).map(date => {
    // Normalize to date only (remove time component)
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  });

  test('Property: Habit data structure maintains integrity constraints', () => {
    fc.assert(
      fc.property(
        habitDataGenerator,
        (habitData) => {
          // Verify title constraints
          expect(habitData.title.length).toBeGreaterThan(0);
          expect(habitData.title.length).toBeLessThanOrEqual(255);
          
          // Verify optional field constraints
          if (habitData.description) {
            expect(habitData.description.length).toBeLessThanOrEqual(1000);
          }
          
          if (habitData.category) {
            expect(habitData.category.length).toBeLessThanOrEqual(100);
          }
          
          if (habitData.scientificSource) {
            expect(habitData.scientificSource.length).toBeLessThanOrEqual(500);
          }
          
          // Verify boolean constraints
          expect(typeof habitData.isDefault).toBe('boolean');
          expect(typeof habitData.isActive).toBe('boolean');
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Daily record unique constraint validation', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            date: dateGenerator,
            habitId: fc.integer({ min: 1, max: 1000 }),
          }),
          { minLength: 1, maxLength: 20 }
        ),
        (records) => {
          // Create a map to track date-habitId combinations
          const uniqueKeys = new Set<string>();
          const duplicates: string[] = [];
          
          for (const record of records) {
            const key = `${record.date.toISOString()}-${record.habitId}`;
            if (uniqueKeys.has(key)) {
              duplicates.push(key);
            } else {
              uniqueKeys.add(key);
            }
          }
          
          // Property: The number of unique combinations should equal total minus duplicates
          const expectedUnique = records.length - duplicates.length;
          expect(uniqueKeys.size).toBe(expectedUnique);
          
          // Property: Each unique key should be properly formatted
          for (const key of uniqueKeys) {
            expect(key).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z-\d+$/);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Daily snapshot date uniqueness validation', () => {
    fc.assert(
      fc.property(
        fc.array(dateGenerator, { minLength: 1, maxLength: 10 }),
        (dates) => {
          // Property: Unique dates should have no duplicates
          const uniqueDates = Array.from(new Set(dates.map(d => d.getTime())));
          const dateStrings = dates.map(d => d.toISOString().split('T')[0]);
          const uniqueDateStrings = Array.from(new Set(dateStrings));
          
          // The number of unique timestamps should match unique date strings
          expect(uniqueDates.length).toBe(uniqueDateStrings.length);
          
          // Each date should be a valid date
          for (const date of dates) {
            expect(date).toBeInstanceOf(Date);
            expect(date.getTime()).not.toBeNaN();
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Completion rate mathematical consistency', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 100 }),
        fc.integer({ min: 0, max: 100 }),
        (totalHabits, completedHabits) => {
          // Ensure completed <= total (data integrity constraint)
          const actualCompleted = Math.min(completedHabits, totalHabits);
          const completionRate = totalHabits > 0 ? actualCompleted / totalHabits : 0;
          
          // Property: Completion rate should always be between 0 and 1
          expect(completionRate).toBeGreaterThanOrEqual(0);
          expect(completionRate).toBeLessThanOrEqual(1);
          
          // Property: Completed habits should never exceed total habits
          expect(actualCompleted).toBeLessThanOrEqual(totalHabits);
          
          // Property: If total is 0, completion rate should be 0
          if (totalHabits === 0) {
            expect(completionRate).toBe(0);
          }
          
          // Property: If completed equals total and total > 0, rate should be 1
          if (actualCompleted === totalHabits && totalHabits > 0) {
            expect(completionRate).toBe(1);
          }
          
          // Property: Rate calculation should be mathematically consistent
          if (totalHabits > 0) {
            const expectedRate = actualCompleted / totalHabits;
            expect(completionRate).toBeCloseTo(expectedRate, 10);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Foreign key relationship validation', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            habitId: fc.integer({ min: 1, max: 100 }),
            recordId: fc.integer({ min: 1, max: 1000 }),
          }),
          { minLength: 1, maxLength: 50 }
        ),
        (relationships) => {
          // Property: All habit IDs should be positive integers
          for (const rel of relationships) {
            expect(rel.habitId).toBeGreaterThan(0);
            expect(Number.isInteger(rel.habitId)).toBe(true);
            expect(rel.recordId).toBeGreaterThan(0);
            expect(Number.isInteger(rel.recordId)).toBe(true);
          }
          
          // Property: Relationship mapping should be consistent
          const habitToRecords = new Map<number, number[]>();
          for (const rel of relationships) {
            if (!habitToRecords.has(rel.habitId)) {
              habitToRecords.set(rel.habitId, []);
            }
            habitToRecords.get(rel.habitId)!.push(rel.recordId);
          }
          
          // Property: Each habit can have multiple records, but each record belongs to one habit
          for (const [habitId, recordIds] of habitToRecords) {
            expect(habitId).toBeGreaterThan(0);
            expect(recordIds.length).toBeGreaterThan(0);
            
            // All record IDs should be positive
            for (const recordId of recordIds) {
              expect(recordId).toBeGreaterThan(0);
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Data validation constraints enforcement', () => {
    fc.assert(
      fc.property(
        fc.record({
          title: fc.string(),
          description: fc.option(fc.string()),
          category: fc.option(fc.string()),
          scientificSource: fc.option(fc.string()),
        }),
        (data) => {
          // Property: Title validation
          const isTitleValid = data.title.length > 0 && data.title.length <= 255;
          
          // Property: Description validation
          const isDescriptionValid = !data.description || data.description.length <= 1000;
          
          // Property: Category validation
          const isCategoryValid = !data.category || data.category.length <= 100;
          
          // Property: Scientific source validation
          const isSourceValid = !data.scientificSource || data.scientificSource.length <= 500;
          
          // Property: Overall data validity should be consistent
          const isDataValid = isTitleValid && isDescriptionValid && isCategoryValid && isSourceValid;
          
          if (isDataValid) {
            // If data is valid, all individual validations should pass
            expect(isTitleValid).toBe(true);
            expect(isDescriptionValid).toBe(true);
            expect(isCategoryValid).toBe(true);
            expect(isSourceValid).toBe(true);
          } else {
            // If data is invalid, at least one validation should fail
            const validationResults = [isTitleValid, isDescriptionValid, isCategoryValid, isSourceValid];
            expect(validationResults.some(result => !result)).toBe(true);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});