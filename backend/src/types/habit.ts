import { Prisma } from '@prisma/client';

// Core domain types
export interface Habit {
  id: number;
  title: string;
  description: string | null;
  category: string | null;
  scientificSource: string | null;
  isDefault: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface DailyRecord {
  id: number;
  date: Date;
  habitId: number;
  completedAt: Date | null;
  createdAt: Date;
  habit?: Habit;
}

export interface DailySnapshot {
  id: number;
  date: Date;
  totalHabits: number;
  completedHabits: number;
  completionRate: Prisma.Decimal;
  snapshotData: Prisma.JsonValue | null;
  createdAt: Date;
}

// Computed types for business logic
export interface DailyProgress {
  date: string;
  records: DailyRecord[];
  totalHabits: number;
  completedHabits: number;
  completionRate: number;
}

export interface HabitWithRecords extends Habit {
  dailyRecords: DailyRecord[];
}

export interface DailyRecordWithHabit extends DailyRecord {
  habit: Habit;
}

// Request/Response types
export interface CreateHabitRequest {
  title: string;
  description?: string;
  category?: string;
  scientificSource?: string;
}

export interface UpdateHabitRequest {
  title?: string;
  description?: string;
  category?: string;
  scientificSource?: string;
  isActive?: boolean;
}

export interface CompleteHabitRequest {
  habitId: number;
}

export interface HabitResponse {
  id: number;
  title: string;
  description: string | null;
  category: string | null;
  scientificSource: string | null;
  isDefault: boolean;
  isActive: boolean;
}

export interface DailyRecordResponse {
  id: number;
  date: string;
  habitId: number;
  completedAt: string | null;
  habit?: HabitResponse;
}

export interface DailyProgressResponse {
  date: string;
  records: DailyRecordResponse[];
  totalHabits: number;
  completedHabits: number;
  completionRate: number;
}

export interface HistoryResponse {
  date: string;
  totalHabits: number;
  completedHabits: number;
  completionRate: number;
}

// Validation and utility types
export type HabitCategory = 
  | 'physical'
  | 'mental'
  | 'social'
  | 'productivity'
  | 'health'
  | 'learning'
  | 'creativity'
  | 'mindfulness';

export interface HabitFilter {
  category?: HabitCategory;
  isActive?: boolean;
  isDefault?: boolean;
}

export interface DateRange {
  startDate: Date;
  endDate: Date;
}

// Error types
export interface ApiError {
  message: string;
  code: string;
  details?: Record<string, any>;
}

// Database operation types
export type CreateHabitData = Omit<Habit, 'id' | 'createdAt' | 'updatedAt'>;
export type UpdateHabitData = Partial<Omit<Habit, 'id' | 'createdAt' | 'updatedAt'>>;
export type CreateDailyRecordData = Omit<DailyRecord, 'id' | 'createdAt'>;
export type CreateDailySnapshotData = Omit<DailySnapshot, 'id' | 'createdAt'>;