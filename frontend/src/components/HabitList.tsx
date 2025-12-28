import { Habit, DailyRecord } from '../types/habit';
import { HabitItem } from './HabitItem';

interface HabitListProps {
  habits: Habit[];
  records: DailyRecord[];
  onToggleComplete: (habitId: number, isCompleted: boolean) => void;
}

export function HabitList({ habits, records, onToggleComplete }: HabitListProps) {
  // Create a map of habit records for quick lookup
  const recordsMap = new Map(records.map(record => [record.habitId, record]));

  // Filter only active habits
  const activeHabits = habits.filter(habit => habit.isActive);

  // Separate completed and pending habits for better UX
  const completedHabits = activeHabits.filter(habit => {
    const record = recordsMap.get(habit.id);
    return record?.completedAt;
  });

  const pendingHabits = activeHabits.filter(habit => {
    const record = recordsMap.get(habit.id);
    return !record?.completedAt;
  });

  if (activeHabits.length === 0) {
    return (
      <div className="habit-list-empty">
        <p>No active habits found. Add some habits to get started!</p>
      </div>
    );
  }

  return (
    <div className="habit-list">
      {pendingHabits.length > 0 && (
        <section className="habit-section">
          <h2 className="section-title">Today's Habits</h2>
          <div className="habit-items">
            {pendingHabits.map(habit => (
              <HabitItem
                key={habit.id}
                habit={habit}
                record={recordsMap.get(habit.id)}
                onToggleComplete={onToggleComplete}
              />
            ))}
          </div>
        </section>
      )}

      {completedHabits.length > 0 && (
        <section className="habit-section">
          <h2 className="section-title">Completed ({completedHabits.length})</h2>
          <div className="habit-items">
            {completedHabits.map(habit => (
              <HabitItem
                key={habit.id}
                habit={habit}
                record={recordsMap.get(habit.id)}
                onToggleComplete={onToggleComplete}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}