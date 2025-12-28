import { useEffect } from 'react';
import { HabitManager } from '../components/HabitManager';
import { useHabitStore } from '../store';

export function ManageHabitsPage() {
  const {
    habits,
    isLoadingHabits,
    error,
    loadHabits,
    clearError
  } = useHabitStore();

  // Initialize data on page load
  useEffect(() => {
    loadHabits();
  }, [loadHabits]);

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
  if (isLoadingHabits) {
    return (
      <div className="page-content">
        <div className="loading">
          <p>Loading habits...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-content">
      <HabitManager habits={habits} />
    </div>
  );
}