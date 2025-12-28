import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { Habit, DailyProgress, DailySnapshot } from '../types/habit';
import { habitService } from '../services/habitService';
import { storageService } from '../services/storageService';

interface HabitState {
  // Data state
  habits: Habit[];
  dailyProgress: DailyProgress | null;
  selectedDate: string;
  history: DailySnapshot[];
  
  // Loading states
  isLoading: boolean;
  isLoadingHabits: boolean;
  isLoadingDaily: boolean;
  isLoadingHistory: boolean;
  
  // Error states
  error: string | null;
  
  // Actions
  loadHabits: () => Promise<void>;
  createHabit: (habit: Omit<Habit, 'id'>) => Promise<void>;
  updateHabit: (id: number, habit: Partial<Habit>) => Promise<void>;
  deleteHabit: (id: number) => Promise<void>;
  
  loadDailyProgress: (date: string) => Promise<void>;
  toggleHabitCompletion: (habitId: number, date: string) => Promise<void>;
  
  loadHistory: () => Promise<void>;
  setSelectedDate: (date: string) => void;
  
  // Utility actions
  clearError: () => void;
  syncOfflineData: () => Promise<void>;
}

export const useHabitStore = create<HabitState>()(
  devtools(
    (set, get) => ({
      // Initial state
      habits: [],
      dailyProgress: null,
      selectedDate: new Date().toISOString().split('T')[0],
      history: [],
      
      isLoading: false,
      isLoadingHabits: false,
      isLoadingDaily: false,
      isLoadingHistory: false,
      
      error: null,
      
      // Habit management actions
      loadHabits: async () => {
        set({ isLoadingHabits: true, error: null });
        try {
          const habits = await habitService.getHabits();
          set({ habits, isLoadingHabits: false });
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to load habits';
          set({ error: errorMessage, isLoadingHabits: false });
        }
      },
      
      createHabit: async (habitData) => {
        set({ isLoading: true, error: null });
        try {
          const newHabit = await habitService.createHabit(habitData);
          set(state => ({
            habits: [...state.habits, newHabit],
            isLoading: false
          }));
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to create habit';
          set({ error: errorMessage, isLoading: false });
        }
      },
      
      updateHabit: async (id, habitData) => {
        set({ isLoading: true, error: null });
        try {
          const updatedHabit = await habitService.updateHabit(id, habitData);
          set(state => ({
            habits: state.habits.map(h => h.id === id ? updatedHabit : h),
            isLoading: false
          }));
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to update habit';
          set({ error: errorMessage, isLoading: false });
        }
      },
      
      deleteHabit: async (id) => {
        set({ isLoading: true, error: null });
        try {
          await habitService.deleteHabit(id);
          set(state => ({
            habits: state.habits.filter(h => h.id !== id),
            isLoading: false
          }));
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to delete habit';
          set({ error: errorMessage, isLoading: false });
        }
      },
      
      // Daily progress actions
      loadDailyProgress: async (date) => {
        set({ isLoadingDaily: true, error: null });
        try {
          // Try to get from cache first
          const cached = storageService.getCachedDailyProgress(date);
          if (cached && !storageService.needsSync()) {
            set({ dailyProgress: cached, isLoadingDaily: false });
            return;
          }
          
          // Fetch from API
          const progress = await habitService.getDailyRecords(date);
          
          // Cache the result
          storageService.cacheDailyProgress(date, progress);
          storageService.setLastSyncTime(new Date().toISOString());
          
          set({ dailyProgress: progress, isLoadingDaily: false });
        } catch (error) {
          // If API fails, try to use cached data
          const cached = storageService.getCachedDailyProgress(date);
          if (cached) {
            set({ dailyProgress: cached, isLoadingDaily: false });
          } else {
            const errorMessage = error instanceof Error ? error.message : 'Failed to load daily progress';
            set({ error: errorMessage, isLoadingDaily: false });
          }
        }
      },
      
      toggleHabitCompletion: async (habitId, date) => {
        const { dailyProgress } = get();
        if (!dailyProgress) return;
        
        // Find the record for this habit
        const existingRecord = dailyProgress.records.find(r => r.habitId === habitId);
        const isCurrentlyCompleted = !!existingRecord?.completedAt;
        
        // Optimistic update
        const updatedRecords = isCurrentlyCompleted
          ? dailyProgress.records.map(r => 
              r.habitId === habitId ? { ...r, completedAt: undefined } : r
            )
          : dailyProgress.records.map(r => 
              r.habitId === habitId ? { ...r, completedAt: new Date() } : r
            );
        
        const completedCount = updatedRecords.filter(r => r.completedAt).length;
        const updatedProgress: DailyProgress = {
          ...dailyProgress,
          records: updatedRecords,
          completedHabits: completedCount,
          completionRate: (completedCount / dailyProgress.totalHabits) * 100
        };
        
        set({ dailyProgress: updatedProgress });
        
        // Cache the optimistic update
        storageService.cacheDailyProgress(date, updatedProgress);
        
        try {
          if (isCurrentlyCompleted) {
            await habitService.uncompleteHabit(date, habitId);
          } else {
            await habitService.completeHabit(date, habitId);
          }
          
          // Update sync timestamp on successful API call
          storageService.setLastSyncTime(new Date().toISOString());
        } catch (error) {
          // Revert optimistic update on error
          set({ dailyProgress });
          const errorMessage = error instanceof Error ? error.message : 'Failed to update habit completion';
          set({ error: errorMessage });
        }
      },
      
      // History actions
      loadHistory: async () => {
        set({ isLoadingHistory: true, error: null });
        try {
          const historyData = await habitService.getHistory();
          // Convert DailyProgress to DailySnapshot format
          const history: DailySnapshot[] = historyData.map((progress, index) => ({
            id: index + 1,
            date: progress.date,
            totalHabits: progress.totalHabits,
            completedHabits: progress.completedHabits,
            completionRate: progress.completionRate,
            snapshotData: { records: progress.records }
          }));
          set({ history, isLoadingHistory: false });
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to load history';
          set({ error: errorMessage, isLoadingHistory: false });
        }
      },
      
      setSelectedDate: (date) => {
        set({ selectedDate: date });
        // Automatically load daily progress for the selected date
        get().loadDailyProgress(date);
      },
      
      // Utility actions
      clearError: () => set({ error: null }),
      
      syncOfflineData: async () => {
        const { selectedDate } = get();
        try {
          // Re-fetch current day's data to sync any offline changes
          await get().loadDailyProgress(selectedDate);
          await get().loadHistory();
        } catch (error) {
          console.warn('Failed to sync offline data:', error);
        }
      }
    }),
    {
      name: 'habit-store'
    }
  )
);