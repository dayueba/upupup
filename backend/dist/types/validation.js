"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IdParamSchema = exports.PaginationSchema = exports.HabitFilterSchema = exports.DateRangeSchema = exports.DateParamSchema = exports.CompleteHabitSchema = exports.UpdateHabitSchema = exports.CreateHabitSchema = void 0;
const zod_1 = require("zod");
exports.CreateHabitSchema = zod_1.z.object({
    title: zod_1.z.string().min(1, 'Title is required').max(255, 'Title too long'),
    description: zod_1.z.string().max(1000, 'Description too long').optional(),
    category: zod_1.z.string().max(100, 'Category too long').optional(),
    scientificSource: zod_1.z.string().max(500, 'Scientific source too long').optional(),
});
exports.UpdateHabitSchema = zod_1.z.object({
    title: zod_1.z.string().min(1, 'Title is required').max(255, 'Title too long').optional(),
    description: zod_1.z.string().max(1000, 'Description too long').optional(),
    category: zod_1.z.string().max(100, 'Category too long').optional(),
    scientificSource: zod_1.z.string().max(500, 'Scientific source too long').optional(),
    isActive: zod_1.z.boolean().optional(),
});
exports.CompleteHabitSchema = zod_1.z.object({
    habitId: zod_1.z.number().int().positive('Habit ID must be a positive integer'),
});
exports.DateParamSchema = zod_1.z.object({
    date: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
});
exports.DateRangeSchema = zod_1.z.object({
    startDate: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Start date must be in YYYY-MM-DD format'),
    endDate: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'End date must be in YYYY-MM-DD format'),
}).refine((data) => new Date(data.startDate) <= new Date(data.endDate), {
    message: 'Start date must be before or equal to end date',
    path: ['startDate'],
});
exports.HabitFilterSchema = zod_1.z.object({
    category: zod_1.z.string().optional(),
    isActive: zod_1.z.string().transform((val) => val === 'true').optional(),
    isDefault: zod_1.z.string().transform((val) => val === 'true').optional(),
});
exports.PaginationSchema = zod_1.z.object({
    page: zod_1.z.string().transform((val) => parseInt(val, 10)).pipe(zod_1.z.number().int().min(1)).optional().default('1'),
    limit: zod_1.z.string().transform((val) => parseInt(val, 10)).pipe(zod_1.z.number().int().min(1).max(100)).optional().default('20'),
});
exports.IdParamSchema = zod_1.z.object({
    id: zod_1.z.string().transform((val) => parseInt(val, 10)).pipe(zod_1.z.number().int().positive('ID must be a positive integer')),
});
//# sourceMappingURL=validation.js.map