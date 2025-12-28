import { DailyRecordRepository } from '../models/DailyRecordRepository.js';
import { HabitRepository } from '../models/HabitRepository.js';
import { 
  DailyProgress,
  DailyRecordResponse,
  DailyProgressResponse,
  Habit,
  DailyRecord,
  DailyRecordWithHabit
} from '../types/habit.js';
import { startOfDay, format } from 'date-fns';

export class DailyRecordService {
  constructor(
    private dailyRecordRepository: DailyRecordRepository,
    private habitRepository: HabitRepository
  ) {}

  /**
   * Generate daily task list for a specific date
   * Creates records for all active habits if they don't exist
   */
  async generateDailyTaskList(date: Date): Promise<DailyProgressResponse> {
    const normalizedDate = startOfDay(date);
    
    // Get all active habits
    const activeHabits = await this.habitRepository.findActive();
    
    // Get existing records for this date
    const existingRecords = await this.dailyRecordRepository.findByDate(normalizedDate);
    const existingHabitIds = new Set(existingRecords.map(record => record.habitId));
    
    // Create records for habits that don't have records yet
    const newRecords: DailyRecord[] = [];
    for (const habit of activeHabits) {
      if (!existingHabitIds.has(habit.id)) {
        const newRecord = await this.dailyRecordRepository.create({
          date: normalizedDate,
          habitId: habit.id,
          completedAt: null,
        });
        newRecords.push(newRecord);
      }
    }
    
    // Get all records for this date (existing + new)
    const allRecords = await this.dailyRecordRepository.findByDate(normalizedDate);
    
    return this.buildDailyProgressResponse(normalizedDate, allRecords);
  }

  /**
   * Get daily progress for a specific date
   */
  async getDailyProgress(date: Date): Promise<DailyProgressResponse> {
    const normalizedDate = startOfDay(date);
    const records = await this.dailyRecordRepository.findByDate(normalizedDate);
    
    // If no records exist, generate them
    if (records.length === 0) {
      return this.generateDailyTaskList(normalizedDate);
    }
    
    return this.buildDailyProgressResponse(normalizedDate, records);
  }

  /**
   * Toggle completion status of a habit for a specific date
   */
  async toggleHabitCompletion(date: Date, habitId: number): Promise<DailyRecordResponse> {
    const normalizedDate = startOfDay(date);
    
    // Check if habit exists and is active
    const habit = await this.habitRepository.findById(habitId);
    if (!habit) {
      throw new Error(`Habit with id ${habitId} not found`);
    }
    
    if (!habit.isActive) {
      throw new Error(`Habit with id ${habitId} is not active`);
    }
    
    // Get existing record
    const existingRecord = await this.dailyRecordRepository.findByDateAndHabit(normalizedDate, habitId);
    
    // Toggle completion status
    const isCurrentlyCompleted = !!existingRecord?.completedAt;
    const newCompletedAt = isCurrentlyCompleted ? null : new Date();
    
    const updatedRecord = await this.dailyRecordRepository.upsert(
      normalizedDate,
      habitId,
      newCompletedAt
    );
    
    return this.toDailyRecordResponse(updatedRecord, habit);
  }

  /**
   * Mark a habit as completed for a specific date
   */
  async markHabitCompleted(date: Date, habitId: number): Promise<DailyRecordResponse> {
    const normalizedDate = startOfDay(date);
    
    // Check if habit exists and is active
    const habit = await this.habitRepository.findById(habitId);
    if (!habit) {
      throw new Error(`Habit with id ${habitId} not found`);
    }
    
    if (!habit.isActive) {
      throw new Error(`Habit with id ${habitId} is not active`);
    }
    
    const updatedRecord = await this.dailyRecordRepository.markCompleted(normalizedDate, habitId);
    return this.toDailyRecordResponse(updatedRecord, habit);
  }

  /**
   * Mark a habit as incomplete for a specific date
   */
  async markHabitIncomplete(date: Date, habitId: number): Promise<DailyRecordResponse> {
    const normalizedDate = startOfDay(date);
    
    // Check if habit exists and is active
    const habit = await this.habitRepository.findById(habitId);
    if (!habit) {
      throw new Error(`Habit with id ${habitId} not found`);
    }
    
    const updatedRecord = await this.dailyRecordRepository.markIncomplete(normalizedDate, habitId);
    return this.toDailyRecordResponse(updatedRecord, habit);
  }

  /**
   * Reset all tasks for a new day
   * This is called when the date changes to ensure fresh task list
   */
  async resetTasksForNewDay(date: Date): Promise<DailyProgressResponse> {
    const normalizedDate = startOfDay(date);
    
    // Get all active habits
    const activeHabits = await this.habitRepository.findActive();
    
    // Create fresh records for all active habits (all incomplete)
    const records: DailyRecord[] = [];
    for (const habit of activeHabits) {
      // Check if record already exists for this date
      const existingRecord = await this.dailyRecordRepository.findByDateAndHabit(normalizedDate, habit.id);
      
      if (!existingRecord) {
        // Create new incomplete record
        const newRecord = await this.dailyRecordRepository.create({
          date: normalizedDate,
          habitId: habit.id,
          completedAt: null,
        });
        records.push(newRecord);
      } else {
        records.push(existingRecord);
      }
    }
    
    // Get all records with habit information
    const recordsWithHabits = await this.dailyRecordRepository.findByDate(normalizedDate);
    
    return this.buildDailyProgressResponse(normalizedDate, recordsWithHabits);
  }

  /**
   * Get completion statistics for a specific date
   */
  async getCompletionStats(date: Date): Promise<{ total: number; completed: number; completionRate: number }> {
    const normalizedDate = startOfDay(date);
    const stats = await this.dailyRecordRepository.getCompletionStats(normalizedDate);
    
    return {
      ...stats,
      completionRate: stats.total > 0 ? stats.completed / stats.total : 0,
    };
  }

  /**
   * Get completion statistics for a date range
   */
  async getCompletionStatsForRange(startDate: Date, endDate: Date): Promise<Array<{
    date: string;
    total: number;
    completed: number;
    completionRate: number;
  }>> {
    const normalizedStartDate = startOfDay(startDate);
    const normalizedEndDate = startOfDay(endDate);
    
    const stats = await this.dailyRecordRepository.getCompletionStatsForRange(
      normalizedStartDate,
      normalizedEndDate
    );
    
    return stats.map(stat => ({
      ...stat,
      date: format(stat.date, 'yyyy-MM-dd'),
    }));
  }

  /**
   * Check if tasks need to be reset (when date changes)
   */
  async shouldResetTasks(currentDate: Date): Promise<boolean> {
    const normalizedDate = startOfDay(currentDate);
    const today = startOfDay(new Date());
    
    // If the requested date is today, check if we have any records
    if (normalizedDate.getTime() === today.getTime()) {
      const records = await this.dailyRecordRepository.findByDate(normalizedDate);
      const activeHabits = await this.habitRepository.findActive();
      
      // Reset needed if we don't have records for all active habits
      return records.length < activeHabits.length;
    }
    
    return false;
  }

  private buildDailyProgressResponse(date: Date, records: DailyRecordWithHabit[]): DailyProgressResponse {
    const completedCount = records.filter(record => record.completedAt !== null).length;
    const totalCount = records.length;
    
    return {
      date: format(date, 'yyyy-MM-dd'),
      records: records.map(record => this.toDailyRecordResponse(record, record.habit)),
      totalHabits: totalCount,
      completedHabits: completedCount,
      completionRate: totalCount > 0 ? completedCount / totalCount : 0,
    };
  }

  private toDailyRecordResponse(record: DailyRecord, habit: Habit): DailyRecordResponse {
    return {
      id: record.id,
      date: format(record.date, 'yyyy-MM-dd'),
      habitId: record.habitId,
      completedAt: record.completedAt ? record.completedAt.toISOString() : null,
      habit: {
        id: habit.id,
        title: habit.title,
        description: habit.description,
        category: habit.category,
        scientificSource: habit.scientificSource,
        isDefault: habit.isDefault,
        isActive: habit.isActive,
      },
    };
  }
}