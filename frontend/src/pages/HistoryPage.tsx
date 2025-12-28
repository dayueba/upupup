import { useEffect } from 'react';
import { HistoryView } from '../components/HistoryView';
import { useHabitStore } from '../store';

export function HistoryPage() {
  const {
    history,
    selectedDate,
    dailyProgress,
    isLoadingHistory,
    error,
    loadHistory,
    loadDailyProgress,
    setSelectedDate,
    clearError
  } = useHabitStore();

  // Initialize data on page load
  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleDateSelect = (date: string) => {
    setSelectedDate(date);
    loadDailyProgress(date);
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
  if (isLoadingHistory) {
    return (
      <div className="page-content">
        <div className="loading">
          <p>Loading history...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-content">
      <HistoryView
        snapshots={history}
        onDateSelect={handleDateSelect}
        selectedDate={selectedDate}
        dailyProgress={dailyProgress || undefined}
      />
    </div>
  );
}