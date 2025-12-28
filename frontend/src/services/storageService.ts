import { DailyProgress } from '@/types/habit';

const STORAGE_KEYS = {
  DAILY_CACHE: 'daily_habit_cache',
  LAST_SYNC: 'last_sync_timestamp',
} as const;

export const storageService = {
  // Cache daily progress data
  cacheDailyProgress(date: string, progress: DailyProgress): void {
    try {
      const cache = this.getDailyCache();
      cache[date] = {
        ...progress,
        cachedAt: new Date().toISOString(),
      };
      localStorage.setItem(STORAGE_KEYS.DAILY_CACHE, JSON.stringify(cache));
    } catch (error) {
      console.warn('Failed to cache daily progress:', error);
    }
  },

  getCachedDailyProgress(date: string): DailyProgress | null {
    try {
      const cache = this.getDailyCache();
      const cached = cache[date];
      if (cached) {
        // Remove the cachedAt property before returning
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { cachedAt, ...progress } = cached;
        return progress;
      }
      return null;
    } catch (error) {
      console.warn('Failed to get cached daily progress:', error);
      return null;
    }
  },

  getDailyCache(): Record<string, DailyProgress & { cachedAt: string }> {
    try {
      const cached = localStorage.getItem(STORAGE_KEYS.DAILY_CACHE);
      return cached ? JSON.parse(cached) : {};
    } catch (error) {
      console.warn('Failed to parse daily cache:', error);
      return {};
    }
  },

  // Sync timestamp management
  setLastSyncTime(timestamp: string): void {
    try {
      localStorage.setItem(STORAGE_KEYS.LAST_SYNC, timestamp);
    } catch (error) {
      console.warn('Failed to set last sync time:', error);
    }
  },

  getLastSyncTime(): string | null {
    try {
      return localStorage.getItem(STORAGE_KEYS.LAST_SYNC);
    } catch (error) {
      console.warn('Failed to get last sync time:', error);
      return null;
    }
  },

  // Clear cache
  clearCache(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.DAILY_CACHE);
      localStorage.removeItem(STORAGE_KEYS.LAST_SYNC);
    } catch (error) {
      console.warn('Failed to clear cache:', error);
    }
  },

  // Check if data needs sync (older than 5 minutes)
  needsSync(): boolean {
    const lastSync = this.getLastSyncTime();
    if (!lastSync) return true;
    
    const lastSyncTime = new Date(lastSync);
    const now = new Date();
    const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
    
    return lastSyncTime < fiveMinutesAgo;
  },
};