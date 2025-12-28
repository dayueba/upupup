import { useEffect } from 'react';
import { HabitList } from '../components/HabitList';
import { ProgressSummary } from '../components/ProgressSummary';
import { useHabitStore } from '../store';
import { useNetworkStatus } from '../hooks/useNetworkStatus';

export function TodayPage() {
  const {
    habits,
    dailyProgress,
    selectedDate,
    isLoadingHabits,
    isLoadingDaily,
    error,
    loadHabits,
    loadDailyProgress,
    toggleHabitCompletion,
    clearError,
    syncOfflineData
  } = useHabitStore();

  const { isOnline, wasOffline } = useNetworkStatus();

  // Initialize data on page load
  useEffect(() => {
    const initializeToday = async () => {
      await Promise.all([
        loadHabits(),
        loadDailyProgress(selectedDate)
      ]);
    };

    initializeToday();
  }, [loadHabits, loadDailyProgress, selectedDate]);

  // Handle reconnection after being offline
  useEffect(() => {
    if (isOnline && wasOffline) {
      syncOfflineData();
    }
  }, [isOnline, wasOffline, syncOfflineData]);

  const handleToggleComplete = (habitId: number, _isCompleted: boolean) => {
    toggleHabitCompletion(habitId, selectedDate);
  };

  // Show error message if there's an error
  if (error) {
    return (
      <div className="page-content">
        <div className="error-message">
          <p>Error: {error}</p>
          <button onClick={clearError}>Dismiss</button>
        </div>
      </div>
    );
  }

  // Show loading state
  if (isLoadingHabits || isLoadingDaily) {
    return (
      <div className="page-content">
        <div className="loading">
          <p>Loading today's habits...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-content">
      {!isOnline && (
        <div className="offline-indicator">
          <p>⚠️ You're offline. Changes will sync when connection is restored.</p>
        </div>
      )}
      {wasOffline && isOnline && (
        <div className="sync-indicator">
          <p>✅ Back online! Syncing data...</p>
        </div>
      )}
      
      <ProgressSummary
        habits={habits}
        records={dailyProgress?.records || []}
      />
      
      <HabitList
        habits={habits}
        records={dailyProgress?.records || []}
        onToggleComplete={handleToggleComplete}
      />
    </div>
  );
}