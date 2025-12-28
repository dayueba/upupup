import { Habit, DailyRecord } from '../types/habit';

interface HabitItemProps {
  habit: Habit;
  record?: DailyRecord;
  onToggleComplete: (habitId: number, isCompleted: boolean) => void;
}

export function HabitItem({ habit, record, onToggleComplete }: HabitItemProps) {
  const isCompleted = !!record?.completedAt;

  const handleClick = () => {
    onToggleComplete(habit.id, !isCompleted);
  };

  return (
    <div 
      className={`habit-item ${isCompleted ? 'completed' : 'pending'}`}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleClick();
        }
      }}
    >
      <div className="habit-checkbox">
        <input
          type="checkbox"
          checked={isCompleted}
          onChange={() => {}} // Handled by parent click
          tabIndex={-1}
        />
      </div>
      
      <div className="habit-content">
        <h3 className="habit-title">{habit.title}</h3>
        <p className="habit-description">{habit.description}</p>
        {habit.category && (
          <span className="habit-category">{habit.category}</span>
        )}
      </div>
      
      <div className="habit-status">
        {isCompleted && record?.completedAt && (
          <span className="completion-time">
            {new Date(record.completedAt).toLocaleTimeString()}
          </span>
        )}
      </div>
    </div>
  );
}