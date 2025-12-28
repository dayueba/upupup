import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import * as fc from 'fast-check';
import { HabitList } from '../HabitList';
import { Habit, DailyRecord } from '../../types/habit';

/**
 * **Feature: daily-habit-tracker, Property 4: UI状态一致性**
 * 对于任何任务列表显示，已完成和未完成的习惯项目应当在UI中有明确的视觉区分
 * **验证需求: Requirements 2.4, 2.5**
 */

// Generators for property-based testing
const habitGenerator = fc.record({
  id: fc.integer({ min: 1, max: 1000 }),
  title: fc.string({ minLength: 1, maxLength: 100 }),
  description: fc.string({ minLength: 1, maxLength: 200 }),
  category: fc.string({ minLength: 1, maxLength: 50 }),
  scientificSource: fc.option(fc.string({ minLength: 1, maxLength: 100 }), { nil: undefined }),
  isDefault: fc.boolean(),
  isActive: fc.constant(true) // Only test active habits for UI consistency
});

describe('Property 4: UI State Consistency', () => {
  it('should have clear visual distinction between completed and pending habits', () => {
    fc.assert(
      fc.property(
        fc.array(habitGenerator, { minLength: 1, maxLength: 10 }),
        fc.float({ min: 0, max: 1 }), // Completion ratio
        (habits: Habit[], completionRatio: number) => {
          // Ensure unique habit IDs
          const uniqueHabits = habits.map((habit, index) => ({
            ...habit,
            id: index + 1
          }));

          // Generate records based on completion ratio
          const numToComplete = Math.floor(uniqueHabits.length * completionRatio);
          const records: DailyRecord[] = [];

          for (let i = 0; i < numToComplete; i++) {
            records.push({
              id: i + 1,
              date: new Date().toISOString().split('T')[0],
              habitId: uniqueHabits[i].id,
              completedAt: new Date()
            });
          }

          const mockToggle = () => {};

          // Render the component
          const { container } = render(
            <HabitList
              habits={uniqueHabits}
              records={records}
              onToggleComplete={mockToggle}
            />
          );

          // Check that completed and pending habits have different visual states
          const completedItems = container.querySelectorAll('.habit-item.completed');
          const pendingItems = container.querySelectorAll('.habit-item.pending');

          // Property: The number of completed items should match the number of completion records
          expect(completedItems.length).toBe(records.length);
          
          // Property: The number of pending items should match habits without completion records
          expect(pendingItems.length).toBe(uniqueHabits.length - records.length);

          // Property: Completed items should have visual indicators (strikethrough, different styling)
          completedItems.forEach(item => {
            const title = item.querySelector('.habit-title');
            expect(title).toBeTruthy();
            
            // Check that completed items have the completed class
            expect(item.classList.contains('completed')).toBe(true);
            expect(item.classList.contains('pending')).toBe(false);
          });

          // Property: Pending items should not have completion styling
          pendingItems.forEach(item => {
            const title = item.querySelector('.habit-title');
            expect(title).toBeTruthy();
            
            // Check that pending items have the pending class
            expect(item.classList.contains('pending')).toBe(true);
            expect(item.classList.contains('completed')).toBe(false);
          });

          // Property: Each habit should have exactly one visual state (completed OR pending)
          const allItems = container.querySelectorAll('.habit-item');
          expect(allItems.length).toBe(uniqueHabits.length);
          
          allItems.forEach(item => {
            const isCompleted = item.classList.contains('completed');
            const isPending = item.classList.contains('pending');
            
            // Each item should be either completed or pending, but not both
            expect(isCompleted !== isPending).toBe(true);
          });
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should maintain visual consistency when toggling completion states', () => {
    fc.assert(
      fc.property(
        fc.array(habitGenerator, { minLength: 1, maxLength: 5 }),
        (habits: Habit[]) => {
          // Ensure unique habit IDs
          const uniqueHabits = habits.map((habit, index) => ({
            ...habit,
            id: index + 1
          }));

          let records: DailyRecord[] = [];
          const mockToggle = (habitId: number, isCompleted: boolean) => {
            if (isCompleted) {
              records = [...records.filter(r => r.habitId !== habitId), {
                id: Date.now(),
                date: new Date().toISOString().split('T')[0],
                habitId,
                completedAt: new Date()
              }];
            } else {
              records = records.filter(r => r.habitId !== habitId);
            }
          };

          // Test initial state (all pending)
          const { container, rerender } = render(
            <HabitList
              habits={uniqueHabits}
              records={records}
              onToggleComplete={mockToggle}
            />
          );

          let pendingItems = container.querySelectorAll('.habit-item.pending');
          let completedItems = container.querySelectorAll('.habit-item.completed');
          
          // Initially all should be pending
          expect(pendingItems.length).toBe(uniqueHabits.length);
          expect(completedItems.length).toBe(0);

          // Simulate completing first habit
          mockToggle(uniqueHabits[0].id, true);
          
          rerender(
            <HabitList
              habits={uniqueHabits}
              records={records}
              onToggleComplete={mockToggle}
            />
          );

          pendingItems = container.querySelectorAll('.habit-item.pending');
          completedItems = container.querySelectorAll('.habit-item.completed');

          // Should have one completed, rest pending
          expect(completedItems.length).toBe(1);
          expect(pendingItems.length).toBe(uniqueHabits.length - 1);

          // Simulate uncompleting the habit
          mockToggle(uniqueHabits[0].id, false);
          
          rerender(
            <HabitList
              habits={uniqueHabits}
              records={records}
              onToggleComplete={mockToggle}
            />
          );

          pendingItems = container.querySelectorAll('.habit-item.pending');
          completedItems = container.querySelectorAll('.habit-item.completed');

          // Should be back to all pending
          expect(pendingItems.length).toBe(uniqueHabits.length);
          expect(completedItems.length).toBe(0);
        }
      ),
      { numRuns: 50 }
    );
  });
});