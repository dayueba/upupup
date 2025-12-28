import { DailySnapshotRepository } from '../models/DailySnapshotRepository.js';
import { DailyRecordRepository } from '../models/DailyRecordRepository.js';
import { HabitRepository } from '../models/HabitRepository.js';
import { 
  DailySnapshot,
  HistoryResponse,
  DailyProgressResponse 
} from '../types/habit.js';
import { startOfDay, format, subDays, addDays } from 'date-fns';

export class HistoryService {
  constructor(
    private dailySnapshotRepository: DailySnapshotRepository,
    private dailyRecordRepository: DailyRecordRepository,
    private habitRepository: HabitRepository
  ) {}

  /**
   * Get history overview for a date range
   */
  async getHistoryOverview(startDate: Date, endDate: Date): Promise<HistoryResponse[]> {
    const normalizedStartDate = startOfDay(startDate);
    const normalizedEndDate = startOfDay(endDate);
    
    const snapshots = await this.dailySnapshotRepository.findByDateRange(
      normalizedStartDate,
      normalizedEndDate
    );
    
    return snapshots.map(snapshot => ({
      date: format(snapshot.date, 'yyyy-MM-dd'),
      totalHabits: snapshot.totalHabits,
      completedHabits: snapshot.completedHabits,
      completionRate: Number(snapshot.completionRate),
    }));
  }

  /**
   * Get detailed history for a specific date
   */
  async getHistoryForDate(date: Date): Promise<DailyProgressResponse | null> {
    const normalizedDate = startOfDay(date);
    
    // First try to get from snapshot
    const snapshot = await this.dailySnapshotRepository.findByDate(normalizedDate);
    
    if (snapshot && snapshot.snapshotData) {
      // Reconstruct from snapshot data
      return this.buildProgressFromSnapshot(snapshot);
    }
    
    // Fallback to daily records
    const records = await this.dailyRecordRepository.findByDate(normalizedDate);
    
    if (records.length === 0) {
      return null;
    }
    
    const completedCount = records.filter(record => record.completedAt !== null).length;
    
    return {
      date: format(normalizedDate, 'yyyy-MM-dd'),
      records: records.map(record => ({
        id: record.id,
        date: format(record.date, 'yyyy-MM-dd'),
        habitId: record.habitId,
        completedAt: record.completedAt ? record.completedAt.toISOString() : null,
        habit: record.habit ? {
          id: record.habit.id,
          title: record.habit.title,
          description: record.habit.description,
          category: record.habit.category,
          scientificSource: record.habit.scientificSource,
          isDefault: record.habit.isDefault,
          isActive: record.habit.isActive,
        } : undefined,
      })),
      totalHabits: records.length,
      completedHabits: completedCount,
      completionRate: records.length > 0 ? completedCount / records.length : 0,
    };
  }

  /**
   * Create daily snapshot automatically
   * This should be called at the end of each day
   */
  async createDailySnapshot(date: Date): Promise<DailySnapshot> {
    const normalizedDate = startOfDay(date);
    
    // Check if snapshot already exists
    const existingSnapshot = await this.dailySnapshotRepository.findByDate(normalizedDate);
    if (existingSnapshot) {
      return existingSnapshot;
    }
    
    // Create snapshot from daily records
    return this.dailySnapshotRepository.createFromDailyRecords(normalizedDate);
  }

  /**
   * Update existing snapshot or create new one
   */
  async updateDailySnapshot(date: Date): Promise<DailySnapshot> {
    const normalizedDate = startOfDay(date);
    return this.dailySnapshotRepository.createFromDailyRecords(normalizedDate);
  }

  /**
   * Get recent history (last N days)
   */
  async getRecentHistory(days: number = 30): Promise<HistoryResponse[]> {
    const endDate = startOfDay(new Date());
    const startDate = subDays(endDate, days - 1);
    
    return this.getHistoryOverview(startDate, endDate);
  }

  /**
   * Get completion statistics for a date range
   */
  async getCompletionStatistics(startDate: Date, endDate: Date): Promise<{
    averageCompletionRate: number;
    bestDay: HistoryResponse | null;
    worstDay: HistoryResponse | null;
    totalDays: number;
    daysWithData: number;
  }> {
    const normalizedStartDate = startOfDay(startDate);
    const normalizedEndDate = startOfDay(endDate);
    
    const [averageRate, bestSnapshot, worstSnapshot, allSnapshots] = await Promise.all([
      this.dailySnapshotRepository.getAverageCompletionRate(normalizedStartDate, normalizedEndDate),
      this.dailySnapshotRepository.getBestDay(normalizedStartDate, normalizedEndDate),
      this.dailySnapshotRepository.getWorstDay(normalizedStartDate, normalizedEndDate),
      this.dailySnapshotRepository.findByDateRange(normalizedStartDate, normalizedEndDate),
    ]);
    
    // Calculate total days in range
    const totalDays = Math.ceil((normalizedEndDate.getTime() - normalizedStartDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    
    return {
      averageCompletionRate: averageRate,
      bestDay: bestSnapshot ? {
        date: format(bestSnapshot.date, 'yyyy-MM-dd'),
        totalHabits: bestSnapshot.totalHabits,
        completedHabits: bestSnapshot.completedHabits,
        completionRate: Number(bestSnapshot.completionRate),
      } : null,
      worstDay: worstSnapshot ? {
        date: format(worstSnapshot.date, 'yyyy-MM-dd'),
        totalHabits: worstSnapshot.totalHabits,
        completedHabits: worstSnapshot.completedHabits,
        completionRate: Number(worstSnapshot.completionRate),
      } : null,
      totalDays,
      daysWithData: allSnapshots.length,
    };
  }

  /**
   * Get habit completion trends over time
   */
  async getHabitTrends(habitId: number, days: number = 30): Promise<Array<{
    date: string;
    completed: boolean;
  }>> {
    const endDate = startOfDay(new Date());
    const startDate = subDays(endDate, days - 1);
    
    const records = await this.dailyRecordRepository.findByDateRange(startDate, endDate);
    
    // Filter records for the specific habit
    const habitRecords = records.filter(record => record.habitId === habitId);
    
    // Create a map of dates to completion status
    const recordMap = new Map<string, boolean>();
    habitRecords.forEach(record => {
      const dateKey = format(record.date, 'yyyy-MM-dd');
      recordMap.set(dateKey, record.completedAt !== null);
    });
    
    // Generate array for all days in range
    const trends: Array<{ date: string; completed: boolean }> = [];
    let currentDate = startDate;
    
    while (currentDate <= endDate) {
      const dateKey = format(currentDate, 'yyyy-MM-dd');
      trends.push({
        date: dateKey,
        completed: recordMap.get(dateKey) || false,
      });
      currentDate = addDays(currentDate, 1);
    }
    
    return trends;
  }

  /**
   * Get category-wise completion statistics
   */
  async getCategoryStatistics(date: Date): Promise<Record<string, {
    total: number;
    completed: number;
    completionRate: number;
  }>> {
    const normalizedDate = startOfDay(date);
    
    // Try to get from snapshot first
    const snapshot = await this.dailySnapshotRepository.findByDate(normalizedDate);
    
    if (snapshot && snapshot.snapshotData && typeof snapshot.snapshotData === 'object') {
      const data = snapshot.snapshotData as any;
      if (data.categories) {
        const result: Record<string, { total: number; completed: number; completionRate: number }> = {};
        
        for (const [category, stats] of Object.entries(data.categories as Record<string, any>)) {
          result[category] = {
            total: stats.total,
            completed: stats.completed,
            completionRate: stats.total > 0 ? stats.completed / stats.total : 0,
          };
        }
        
        return result;
      }
    }
    
    // Fallback to calculating from records
    const records = await this.dailyRecordRepository.findByDate(normalizedDate);
    const categoryStats: Record<string, { total: number; completed: number }> = {};
    
    records.forEach(record => {
      const category = record.habit?.category || 'uncategorized';
      
      if (!categoryStats[category]) {
        categoryStats[category] = { total: 0, completed: 0 };
      }
      
      categoryStats[category].total++;
      if (record.completedAt) {
        categoryStats[category].completed++;
      }
    });
    
    // Convert to final format
    const result: Record<string, { total: number; completed: number; completionRate: number }> = {};
    
    for (const [category, stats] of Object.entries(categoryStats)) {
      result[category] = {
        ...stats,
        completionRate: stats.total > 0 ? stats.completed / stats.total : 0,
      };
    }
    
    return result;
  }

  /**
   * Automatically create snapshots for missing days
   */
  async backfillSnapshots(startDate: Date, endDate: Date): Promise<DailySnapshot[]> {
    const normalizedStartDate = startOfDay(startDate);
    const normalizedEndDate = startOfDay(endDate);
    
    const snapshots: DailySnapshot[] = [];
    let currentDate = normalizedStartDate;
    
    while (currentDate <= normalizedEndDate) {
      // Check if snapshot exists
      const existingSnapshot = await this.dailySnapshotRepository.findByDate(currentDate);
      
      if (!existingSnapshot) {
        // Check if there are records for this date
        const records = await this.dailyRecordRepository.findByDate(currentDate);
        
        if (records.length > 0) {
          // Create snapshot from records
          const snapshot = await this.dailySnapshotRepository.createFromDailyRecords(currentDate);
          snapshots.push(snapshot);
        }
      }
      
      currentDate = addDays(currentDate, 1);
    }
    
    return snapshots;
  }

  private buildProgressFromSnapshot(snapshot: DailySnapshot): DailyProgressResponse {
    const snapshotData = snapshot.snapshotData as any;
    
    return {
      date: format(snapshot.date, 'yyyy-MM-dd'),
      records: snapshotData?.records?.map((record: any) => ({
        id: 0, // Snapshot doesn't store record IDs
        date: format(snapshot.date, 'yyyy-MM-dd'),
        habitId: record.habitId,
        completedAt: record.completedAt,
        habit: {
          id: record.habitId,
          title: record.habitTitle,
          description: null,
          category: record.habitCategory,
          scientificSource: null,
          isDefault: false,
          isActive: true,
        },
      })) || [],
      totalHabits: snapshot.totalHabits,
      completedHabits: snapshot.completedHabits,
      completionRate: Number(snapshot.completionRate),
    };
  }
}