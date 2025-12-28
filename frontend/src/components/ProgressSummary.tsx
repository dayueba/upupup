import { Habit, DailyRecord } from '../types/habit';

interface ProgressSummaryProps {
  habits: Habit[];
  records: DailyRecord[];
  date?: string;
}

export function ProgressSummary({ habits, records, date }: ProgressSummaryProps) {
  // Filter only active habits
  const activeHabits = habits.filter(habit => habit.isActive);
  const totalHabits = activeHabits.length;
  
  // Count completed habits
  const completedHabits = records.filter(record => record.completedAt).length;
  
  // Calculate completion rate
  const completionRate = totalHabits > 0 ? (completedHabits / totalHabits) * 100 : 0;
  
  // Format date for display
  const displayDate = date ? new Date(date).toLocaleDateString() : new Date().toLocaleDateString();
  
  // Determine progress status for styling
  const getProgressStatus = () => {
    if (completionRate === 100) return 'complete';
    if (completionRate >= 75) return 'excellent';
    if (completionRate >= 50) return 'good';
    if (completionRate >= 25) return 'fair';
    return 'needs-improvement';
  };

  const progressStatus = getProgressStatus();

  return (
    <div className={`progress-summary ${progressStatus}`}>
      <div className="progress-header">
        <h2 className="progress-title">Daily Progress</h2>
        <span className="progress-date">{displayDate}</span>
      </div>
      
      <div className="progress-stats">
        <div className="progress-circle">
          <svg className="progress-ring" width="120" height="120">
            <circle
              className="progress-ring-background"
              stroke="currentColor"
              strokeWidth="8"
              fill="transparent"
              r="52"
              cx="60"
              cy="60"
            />
            <circle
              className="progress-ring-progress"
              stroke="currentColor"
              strokeWidth="8"
              fill="transparent"
              r="52"
              cx="60"
              cy="60"
              strokeDasharray={`${2 * Math.PI * 52}`}
              strokeDashoffset={`${2 * Math.PI * 52 * (1 - completionRate / 100)}`}
              transform="rotate(-90 60 60)"
            />
          </svg>
          <div className="progress-percentage">
            <span className="percentage-value">{Math.round(completionRate)}%</span>
          </div>
        </div>
        
        <div className="progress-details">
          <div className="progress-item">
            <span className="progress-label">Completed</span>
            <span className="progress-value">{completedHabits}</span>
          </div>
          <div className="progress-item">
            <span className="progress-label">Total</span>
            <span className="progress-value">{totalHabits}</span>
          </div>
          <div className="progress-item">
            <span className="progress-label">Remaining</span>
            <span className="progress-value">{totalHabits - completedHabits}</span>
          </div>
        </div>
      </div>
      
      {completionRate === 100 && totalHabits > 0 && (
        <div className="progress-celebration">
          <span className="celebration-emoji">🎉</span>
          <span className="celebration-text">Perfect day! All habits completed!</span>
        </div>
      )}
      
      {completionRate === 0 && totalHabits > 0 && (
        <div className="progress-encouragement">
          <span className="encouragement-text">Ready to start your day? Let's build some habits!</span>
        </div>
      )}
    </div>
  );
}