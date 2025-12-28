import { describe, it } from 'vitest';
import * as fc from 'fast-check';

describe('Property-Based Testing Setup', () => {
  it('should verify fast-check is working', () => {
    // Simple property test to verify fast-check setup
    fc.assert(
      fc.property(fc.integer(), (n) => {
        return n + 0 === n;
      }),
      { numRuns: 100 }
    );
  });

  it('should test array length property', () => {
    fc.assert(
      fc.property(fc.array(fc.integer()), (arr) => {
        const doubled = [...arr, ...arr];
        return doubled.length === arr.length * 2;
      }),
      { numRuns: 100 }
    );
  });
});