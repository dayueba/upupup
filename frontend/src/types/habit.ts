export interface Habit {
  id: number;
  title: string;
  description: string;
  category: string;
  scientificSource?: string;
  isDefault: boolean;
  isActive: boolean;
}

export interface DailyRecord {
  id: number;
  date: string;
  habitId: number;
  completedAt?: Date;
  habit?: Habit;
}

export interface DailySnapshot {
  id: number;
  date: string;
  totalHabits: number;
  completedHabits: number;
  completionRate: number;
  snapshotData: Record<string, any>;
}

export interface DailyProgress {
  date: string;
  records: DailyRecord[];
  totalHabits: number;
  completedHabits: number;
  completionRate: number;
}