import { z } from 'zod';

// Habit validation schemas
export const CreateHabitSchema = z.object({
  title: z.string().min(1, 'Title is required').max(255, 'Title too long'),
  description: z.string().max(1000, 'Description too long').optional(),
  category: z.string().max(100, 'Category too long').optional(),
  scientificSource: z.string().max(500, 'Scientific source too long').optional(),
});

export const UpdateHabitSchema = z.object({
  title: z.string().min(1, 'Title is required').max(255, 'Title too long').optional(),
  description: z.string().max(1000, 'Description too long').optional(),
  category: z.string().max(100, 'Category too long').optional(),
  scientificSource: z.string().max(500, 'Scientific source too long').optional(),
  isActive: z.boolean().optional(),
});

export const CompleteHabitSchema = z.object({
  habitId: z.number().int().positive('Habit ID must be a positive integer'),
});

// Date validation schemas
export const DateParamSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
});

export const DateRangeSchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Start date must be in YYYY-MM-DD format'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'End date must be in YYYY-MM-DD format'),
}).refine(
  (data) => new Date(data.startDate) <= new Date(data.endDate),
  {
    message: 'Start date must be before or equal to end date',
    path: ['startDate'],
  }
);

// Query parameter schemas
export const HabitFilterSchema = z.object({
  category: z.string().optional(),
  isActive: z.string().transform((val) => val === 'true').optional(),
  isDefault: z.string().transform((val) => val === 'true').optional(),
});

export const PaginationSchema = z.object({
  page: z.string().transform((val) => parseInt(val, 10)).pipe(z.number().int().min(1)).optional().default('1'),
  limit: z.string().transform((val) => parseInt(val, 10)).pipe(z.number().int().min(1).max(100)).optional().default('20'),
});

// ID parameter schema
export const IdParamSchema = z.object({
  id: z.string().transform((val) => parseInt(val, 10)).pipe(z.number().int().positive('ID must be a positive integer')),
});

// Type exports for use in controllers
export type CreateHabitInput = z.infer<typeof CreateHabitSchema>;
export type UpdateHabitInput = z.infer<typeof UpdateHabitSchema>;
export type CompleteHabitInput = z.infer<typeof CompleteHabitSchema>;
export type DateParamInput = z.infer<typeof DateParamSchema>;
export type DateRangeInput = z.infer<typeof DateRangeSchema>;
export type HabitFilterInput = z.infer<typeof HabitFilterSchema>;
export type PaginationInput = z.infer<typeof PaginationSchema>;
export type IdParamInput = z.infer<typeof IdParamSchema>;