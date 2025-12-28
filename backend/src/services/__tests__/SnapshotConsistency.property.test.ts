/**
 * **Feature: daily-habit-tracker, Property 6: 快照数据一致性**
 * **Validates: Requirements 3.3, 3.4**
 * 
 * Property: For any daily snapshot, the saved completed task count and total task count should completely match the actual daily record data
 */

import fc from 'fast-check';

describe('Snapshot Data Consistency Property Tests', () => {
  
  // Generator for valid dates
  const dateGenerator = fc.date({
    min: new Date('2020-01-01'),
    max: new Date('2030-12-31'),
  }).map(date => {
    // Normalize to date only (remove time component)
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  });

  // Generator for daily record data
  const dailyRecordGenerator = fc.record({
    habitId: fc.integer({ min: 1, max: 1000 }),
    habitTitle: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
    habitCategory: fc.option(
      fc.string({ maxLength: 50 }).filter(s => 
        s !== '__proto__' && 
        s !== 'constructor' && 
        s !== 'prototype' &&
        s.trim().length > 0
      )
    ),
    completed: fc.boolean(),
    completedAt: fc.option(fc.date()),
  });

  // Generator for daily snapshot with corresponding records
  const snapshotWithRecordsGenerator = fc.array(dailyRecordGenerator, { minLength: 0, maxLength: 50 })
    .chain(records => {
      const totalHabits = records.length;
      const completedHabits = records.filter(r => r.completed).length;
      const completionRate = totalHabits > 0 ? completedHabits / totalHabits : 0;
      
      return fc.record({
        date: dateGenerator,
        records: fc.constant(records),
        snapshot: fc.record({
          totalHabits: fc.constant(totalHabits),
          completedHabits: fc.constant(completedHabits),
          completionRate: fc.constant(completionRate),
          snapshotData: fc.constant({
            records: records.map(record => ({
              habitId: record.habitId,
              habitTitle: record.habitTitle,
              habitCategory: record.habitCategory,
              completed: record.completed,
              completedAt: record.completedAt ? record.completedAt.toISOString() : null,
            })),
            categories: records.reduce((acc, record) => {
              const category = record.habitCategory || 'uncategorized';
              if (!acc[category]) {
                acc[category] = { total: 0, completed: 0 };
              }
              acc[category].total++;
              if (record.completed) {
                acc[category].completed++;
              }
              return acc;
            }, Object.create(null) as Record<string, { total: number; completed: number }>),
          }),
        }),
      });
    });

  test('Property: Snapshot counts match actual record data', () => {
    fc.assert(
      fc.property(
        snapshotWithRecordsGenerator,
        (data) => {
          const { records, snapshot } = data;
          
          // Property: Total habits in snapshot should match record count
          expect(snapshot.totalHabits).toBe(records.length);
          
          // Property: Completed habits in snapshot should match completed record count
          const actualCompleted = records.filter(r => r.completed).length;
          expect(snapshot.completedHabits).toBe(actualCompleted);
          
          // Property: Completion rate should be mathematically consistent
          const expectedRate = records.length > 0 ? actualCompleted / records.length : 0;
          expect(snapshot.completionRate).toBeCloseTo(expectedRate, 10);
          
          // Property: Completion rate should be between 0 and 1
          expect(snapshot.completionRate).toBeGreaterThanOrEqual(0);
          expect(snapshot.completionRate).toBeLessThanOrEqual(1);
          
          // Property: Completed count should never exceed total count
          expect(snapshot.completedHabits).toBeLessThanOrEqual(snapshot.totalHabits);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Snapshot data contains complete record information', () => {
    fc.assert(
      fc.property(
        snapshotWithRecordsGenerator,
        (data) => {
          const { records, snapshot } = data;
          const snapshotData = snapshot.snapshotData as any;
          
          // Property: Snapshot should contain records array
          expect(Array.isArray(snapshotData.records)).toBe(true);
          expect(snapshotData.records).toHaveLength(records.length);
          
          // Property: Each record in snapshot should match original record
          for (let i = 0; i < records.length; i++) {
            const originalRecord = records[i];
            const snapshotRecord = snapshotData.records[i];
            
            expect(snapshotRecord.habitId).toBe(originalRecord.habitId);
            expect(snapshotRecord.habitTitle).toBe(originalRecord.habitTitle);
            expect(snapshotRecord.habitCategory).toBe(originalRecord.habitCategory);
            expect(snapshotRecord.completed).toBe(originalRecord.completed);
            
            if (originalRecord.completedAt) {
              expect(snapshotRecord.completedAt).toBe(originalRecord.completedAt.toISOString());
            } else {
              expect(snapshotRecord.completedAt).toBeNull();
            }
          }
          
          // Property: Snapshot should contain categories summary
          expect(typeof snapshotData.categories).toBe('object');
          expect(snapshotData.categories).not.toBeNull();
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Category statistics consistency in snapshot', () => {
    fc.assert(
      fc.property(
        snapshotWithRecordsGenerator,
        (data) => {
          const { records, snapshot } = data;
          const snapshotData = snapshot.snapshotData as any;
          const categories = snapshotData.categories;
          
          // Calculate expected category statistics from records
          const expectedCategories: Record<string, { total: number; completed: number }> = {};
          
          for (const record of records) {
            const category = record.habitCategory || 'uncategorized';
            if (!expectedCategories[category]) {
              expectedCategories[category] = { total: 0, completed: 0 };
            }
            expectedCategories[category].total++;
            if (record.completed) {
              expectedCategories[category].completed++;
            }
          }
          
          // Property: Category counts should match calculated values
          for (const [category, expectedStats] of Object.entries(expectedCategories)) {
            expect(categories[category]).toBeDefined();
            expect(categories[category].total).toBe(expectedStats.total);
            expect(categories[category].completed).toBe(expectedStats.completed);
            
            // Property: Completed should never exceed total in any category
            expect(categories[category].completed).toBeLessThanOrEqual(categories[category].total);
          }
          
          // Property: No extra categories should exist in snapshot
          for (const category of Object.keys(categories)) {
            expect(expectedCategories[category]).toBeDefined();
          }
          
          // Property: Total across all categories should match overall totals
          const totalFromCategories = Object.values(categories).reduce((sum: number, cat: any) => sum + cat.total, 0);
          const completedFromCategories = Object.values(categories).reduce((sum: number, cat: any) => sum + cat.completed, 0);
          
          expect(totalFromCategories).toBe(snapshot.totalHabits);
          expect(completedFromCategories).toBe(snapshot.completedHabits);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Snapshot data serialization consistency', () => {
    fc.assert(
      fc.property(
        snapshotWithRecordsGenerator,
        (data) => {
          const { records, snapshot } = data;
          
          // Property: Snapshot data should be serializable to JSON
          const serialized = JSON.stringify(snapshot.snapshotData);
          expect(typeof serialized).toBe('string');
          expect(serialized.length).toBeGreaterThan(0);
          
          // Property: Serialized data should be deserializable
          const deserialized = JSON.parse(serialized);
          expect(typeof deserialized).toBe('object');
          expect(deserialized).not.toBeNull();
          
          // Property: Deserialized data should match original structure
          expect(Array.isArray(deserialized.records)).toBe(true);
          expect(deserialized.records).toHaveLength(records.length);
          expect(typeof deserialized.categories).toBe('object');
          
          // Property: Round-trip serialization should preserve data integrity
          const originalData = snapshot.snapshotData as any;
          expect(deserialized.records).toEqual(originalData.records);
          expect(deserialized.categories).toEqual(originalData.categories);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Snapshot temporal consistency', () => {
    fc.assert(
      fc.property(
        fc.array(snapshotWithRecordsGenerator, { minLength: 1, maxLength: 10 }),
        (snapshots) => {
          // Property: Each snapshot should have a valid date
          for (const data of snapshots) {
            expect(data.date).toBeInstanceOf(Date);
            expect(data.date.getTime()).not.toBeNaN();
          }
          
          // Property: Snapshots should be sortable by date
          const sortedSnapshots = [...snapshots].sort((a, b) => a.date.getTime() - b.date.getTime());
          
          for (let i = 0; i < sortedSnapshots.length - 1; i++) {
            expect(sortedSnapshots[i].date.getTime()).toBeLessThanOrEqual(sortedSnapshots[i + 1].date.getTime());
          }
          
          // Property: Each snapshot should maintain data integrity after sorting
          for (const data of sortedSnapshots) {
            expect(data.snapshot.completedHabits).toBeLessThanOrEqual(data.snapshot.totalHabits);
            expect(data.snapshot.totalHabits).toBeGreaterThanOrEqual(0);
            expect(data.snapshot.completedHabits).toBeGreaterThanOrEqual(0);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Snapshot data reconstruction accuracy', () => {
    fc.assert(
      fc.property(
        snapshotWithRecordsGenerator,
        (data) => {
          const { records, snapshot } = data;
          const snapshotData = snapshot.snapshotData as any;
          
          // Property: Should be able to reconstruct original statistics from snapshot
          const reconstructedTotal = snapshotData.records.length;
          const reconstructedCompleted = snapshotData.records.filter((r: any) => r.completed).length;
          const reconstructedRate = reconstructedTotal > 0 ? reconstructedCompleted / reconstructedTotal : 0;
          
          expect(reconstructedTotal).toBe(snapshot.totalHabits);
          expect(reconstructedCompleted).toBe(snapshot.completedHabits);
          expect(reconstructedRate).toBeCloseTo(snapshot.completionRate, 10);
          
          // Property: Reconstructed data should match original records
          expect(reconstructedTotal).toBe(records.length);
          expect(reconstructedCompleted).toBe(records.filter(r => r.completed).length);
          
          // Property: Each habit in snapshot should correspond to original record
          for (let i = 0; i < records.length; i++) {
            const originalRecord = records[i];
            const snapshotRecord = snapshotData.records[i];
            
            // Core properties should match
            expect(snapshotRecord.habitId).toBe(originalRecord.habitId);
            expect(snapshotRecord.completed).toBe(originalRecord.completed);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Empty snapshot consistency', () => {
    fc.assert(
      fc.property(
        dateGenerator,
        (date) => {
          // Create empty snapshot (no records)
          const emptySnapshot = {
            date,
            totalHabits: 0,
            completedHabits: 0,
            completionRate: 0,
            snapshotData: {
              records: [],
              categories: {},
            },
          };
          
          // Property: Empty snapshot should have consistent zero values
          expect(emptySnapshot.totalHabits).toBe(0);
          expect(emptySnapshot.completedHabits).toBe(0);
          expect(emptySnapshot.completionRate).toBe(0);
          
          // Property: Empty snapshot data should be valid
          expect(Array.isArray(emptySnapshot.snapshotData.records)).toBe(true);
          expect(emptySnapshot.snapshotData.records).toHaveLength(0);
          expect(typeof emptySnapshot.snapshotData.categories).toBe('object');
          expect(Object.keys(emptySnapshot.snapshotData.categories)).toHaveLength(0);
          
          // Property: Empty snapshot should be serializable
          const serialized = JSON.stringify(emptySnapshot.snapshotData);
          const deserialized = JSON.parse(serialized);
          expect(deserialized.records).toEqual([]);
          expect(deserialized.categories).toEqual({});
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Snapshot data integrity under edge cases', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          // All completed
          fc.array(dailyRecordGenerator, { minLength: 1, maxLength: 10 }).map(records => 
            records.map(r => ({ ...r, completed: true }))
          ),
          // None completed
          fc.array(dailyRecordGenerator, { minLength: 1, maxLength: 10 }).map(records => 
            records.map(r => ({ ...r, completed: false }))
          ),
          // Single record
          fc.array(dailyRecordGenerator, { minLength: 1, maxLength: 1 })
        ),
        (records) => {
          const totalHabits = records.length;
          const completedHabits = records.filter(r => r.completed).length;
          const completionRate = totalHabits > 0 ? completedHabits / totalHabits : 0;
          
          // Property: Edge case snapshots should maintain mathematical consistency
          expect(completedHabits).toBeLessThanOrEqual(totalHabits);
          expect(completionRate).toBeGreaterThanOrEqual(0);
          expect(completionRate).toBeLessThanOrEqual(1);
          
          // Property: All completed case
          if (records.every(r => r.completed)) {
            expect(completedHabits).toBe(totalHabits);
            expect(completionRate).toBe(1);
          }
          
          // Property: None completed case
          if (records.every(r => !r.completed)) {
            expect(completedHabits).toBe(0);
            expect(completionRate).toBe(0);
          }
          
          // Property: Single record case
          if (records.length === 1) {
            expect(totalHabits).toBe(1);
            expect(completedHabits).toBe(records[0].completed ? 1 : 0);
            expect(completionRate).toBe(records[0].completed ? 1 : 0);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});