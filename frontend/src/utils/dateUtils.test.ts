import { describe, it, expect } from 'vitest';
import { formatDate, getCurrentDate, isDateToday } from './dateUtils';

describe('Date Utils', () => {
  it('should format date correctly', () => {
    const date = new Date('2023-12-25');
    const formatted = formatDate(date);
    expect(formatted).toBe('2023-12-25');
  });

  it('should get current date', () => {
    const currentDate = getCurrentDate();
    expect(currentDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('should check if date is today', () => {
    const today = new Date();
    expect(isDateToday(today)).toBe(true);
  });
});