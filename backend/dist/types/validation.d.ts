import { z } from 'zod';
export declare const CreateHabitSchema: z.ZodObject<{
    title: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
    category: z.ZodOptional<z.ZodString>;
    scientificSource: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    title: string;
    description?: string | undefined;
    category?: string | undefined;
    scientificSource?: string | undefined;
}, {
    title: string;
    description?: string | undefined;
    category?: string | undefined;
    scientificSource?: string | undefined;
}>;
export declare const UpdateHabitSchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodString>;
    category: z.ZodOptional<z.ZodString>;
    scientificSource: z.ZodOptional<z.ZodString>;
    isActive: z.ZodOptional<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    title?: string | undefined;
    description?: string | undefined;
    category?: string | undefined;
    scientificSource?: string | undefined;
    isActive?: boolean | undefined;
}, {
    title?: string | undefined;
    description?: string | undefined;
    category?: string | undefined;
    scientificSource?: string | undefined;
    isActive?: boolean | undefined;
}>;
export declare const CompleteHabitSchema: z.ZodObject<{
    habitId: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    habitId: number;
}, {
    habitId: number;
}>;
export declare const DateParamSchema: z.ZodObject<{
    date: z.ZodString;
}, "strip", z.ZodTypeAny, {
    date: string;
}, {
    date: string;
}>;
export declare const DateRangeSchema: z.ZodEffects<z.ZodObject<{
    startDate: z.ZodString;
    endDate: z.ZodString;
}, "strip", z.ZodTypeAny, {
    startDate: string;
    endDate: string;
}, {
    startDate: string;
    endDate: string;
}>, {
    startDate: string;
    endDate: string;
}, {
    startDate: string;
    endDate: string;
}>;
export declare const HabitFilterSchema: z.ZodObject<{
    category: z.ZodOptional<z.ZodString>;
    isActive: z.ZodOptional<z.ZodEffects<z.ZodString, boolean, string>>;
    isDefault: z.ZodOptional<z.ZodEffects<z.ZodString, boolean, string>>;
}, "strip", z.ZodTypeAny, {
    category?: string | undefined;
    isDefault?: boolean | undefined;
    isActive?: boolean | undefined;
}, {
    category?: string | undefined;
    isDefault?: string | undefined;
    isActive?: string | undefined;
}>;
export declare const PaginationSchema: z.ZodObject<{
    page: z.ZodDefault<z.ZodOptional<z.ZodPipeline<z.ZodEffects<z.ZodString, number, string>, z.ZodNumber>>>;
    limit: z.ZodDefault<z.ZodOptional<z.ZodPipeline<z.ZodEffects<z.ZodString, number, string>, z.ZodNumber>>>;
}, "strip", z.ZodTypeAny, {
    page: number;
    limit: number;
}, {
    page?: string | undefined;
    limit?: string | undefined;
}>;
export declare const IdParamSchema: z.ZodObject<{
    id: z.ZodPipeline<z.ZodEffects<z.ZodString, number, string>, z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    id: number;
}, {
    id: string;
}>;
export type CreateHabitInput = z.infer<typeof CreateHabitSchema>;
export type UpdateHabitInput = z.infer<typeof UpdateHabitSchema>;
export type CompleteHabitInput = z.infer<typeof CompleteHabitSchema>;
export type DateParamInput = z.infer<typeof DateParamSchema>;
export type DateRangeInput = z.infer<typeof DateRangeSchema>;
export type HabitFilterInput = z.infer<typeof HabitFilterSchema>;
export type PaginationInput = z.infer<typeof PaginationSchema>;
export type IdParamInput = z.infer<typeof IdParamSchema>;
//# sourceMappingURL=validation.d.ts.map