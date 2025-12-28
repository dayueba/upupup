import { 
  CreateHabitSchema, 
  UpdateHabitSchema, 
  CompleteHabitSchema,
  DateParamSchema,
  DateRangeSchema,
  HabitFilterSchema,
  IdParamSchema,
  PaginationSchema,
  CreateHabitInput,
  UpdateHabitInput,
  CompleteHabitInput,
  DateParamInput,
  DateRangeInput,
  HabitFilterInput,
  IdParamInput,
  PaginationInput
} from '../types/validation.js';

/**
 * Validate habit creation data
 */
export function validateCreateHabit(data: unknown): CreateHabitInput {
  try {
    return CreateHabitSchema.parse(data);
  } catch (error) {
    throw new Error(`Habit validation failed: ${error}`);
  }
}

/**
 * Validate habit update data
 */
export function validateUpdateHabit(data: unknown): UpdateHabitInput {
  try {
    return UpdateHabitSchema.parse(data);
  } catch (error) {
    throw new Error(`Habit update validation failed: ${error}`);
  }
}

/**
 * Validate habit completion data
 */
export function validateCompleteHabit(data: unknown): CompleteHabitInput {
  try {
    return CompleteHabitSchema.parse(data);
  } catch (error) {
    throw new Error(`Habit completion validation failed: ${error}`);
  }
}

/**
 * Validate habit ID parameter
 */
export function validateHabitId(id: string): number {
  try {
    const result = IdParamSchema.parse({ id });
    return result.id;
  } catch (error) {
    throw new Error(`Invalid habit ID: ${error}`);
  }
}

/**
 * Validate date parameter
 */
export function validateDateParam(date: string): DateParamInput {
  try {
    return DateParamSchema.parse({ date });
  } catch (error) {
    throw new Error(`Invalid date parameter: ${error}`);
  }
}

/**
 * Validate date range parameters
 */
export function validateDateRange(data: unknown): DateRangeInput {
  try {
    return DateRangeSchema.parse(data);
  } catch (error) {
    throw new Error(`Invalid date range: ${error}`);
  }
}

/**
 * Validate habit filter parameters
 */
export function validateHabitFilter(data: unknown): HabitFilterInput {
  try {
    return HabitFilterSchema.parse(data);
  } catch (error) {
    throw new Error(`Invalid habit filter: ${error}`);
  }
}

/**
 * Validate pagination parameters
 */
export function validatePagination(data: unknown): PaginationInput {
  try {
    return PaginationSchema.parse(data);
  } catch (error) {
    throw new Error(`Invalid pagination parameters: ${error}`);
  }
}

/**
 * Validate and parse date string to Date object
 */
export function parseDate(dateString: string): Date {
  const validated = validateDateParam(dateString);
  const date = new Date(validated.date);
  
  if (isNaN(date.getTime())) {
    throw new Error(`Invalid date: ${dateString}`);
  }
  
  return date;
}

/**
 * Validate and parse date range to Date objects
 */
export function parseDateRange(startDate: string, endDate: string): { startDate: Date; endDate: Date } {
  const validated = validateDateRange({ startDate, endDate });
  
  const start = new Date(validated.startDate);
  const end = new Date(validated.endDate);
  
  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    throw new Error(`Invalid date range: ${startDate} to ${endDate}`);
  }
  
  return { startDate: start, endDate: end };
}

/**
 * Check if a string is a valid ISO date format (YYYY-MM-DD)
 */
export function isValidDateString(dateString: string): boolean {
  try {
    validateDateParam(dateString);
    return true;
  } catch {
    return false;
  }
}

/**
 * Check if a value is a valid positive integer
 */
export function isValidPositiveInteger(value: unknown): boolean {
  if (typeof value === 'number') {
    return Number.isInteger(value) && value > 0;
  }
  
  if (typeof value === 'string') {
    const num = parseInt(value, 10);
    return !isNaN(num) && Number.isInteger(num) && num > 0;
  }
  
  return false;
}

/**
 * Sanitize and validate habit title
 */
export function sanitizeHabitTitle(title: string): string {
  if (typeof title !== 'string') {
    throw new Error('Title must be a string');
  }
  
  const sanitized = title.trim();
  
  if (sanitized.length === 0) {
    throw new Error('Title cannot be empty');
  }
  
  if (sanitized.length > 255) {
    throw new Error('Title is too long (maximum 255 characters)');
  }
  
  return sanitized;
}

/**
 * Sanitize and validate habit description
 */
export function sanitizeHabitDescription(description?: string): string | null {
  if (description === undefined || description === null) {
    return null;
  }
  
  if (typeof description !== 'string') {
    throw new Error('Description must be a string');
  }
  
  const sanitized = description.trim();
  
  if (sanitized.length === 0) {
    return null;
  }
  
  if (sanitized.length > 1000) {
    throw new Error('Description is too long (maximum 1000 characters)');
  }
  
  return sanitized;
}

/**
 * Validate habit category
 */
export function validateHabitCategory(category?: string): string | null {
  if (category === undefined || category === null) {
    return null;
  }
  
  if (typeof category !== 'string') {
    throw new Error('Category must be a string');
  }
  
  const sanitized = category.trim().toLowerCase();
  
  if (sanitized.length === 0) {
    return null;
  }
  
  if (sanitized.length > 100) {
    throw new Error('Category is too long (maximum 100 characters)');
  }
  
  // Optional: validate against known categories
  const validCategories = [
    'physical', 'mental', 'social', 'productivity', 
    'health', 'learning', 'creativity', 'mindfulness'
  ];
  
  if (!validCategories.includes(sanitized)) {
    // For now, allow any category but could be made stricter
    console.warn(`Unknown category: ${sanitized}`);
  }
  
  return sanitized;
}