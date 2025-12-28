import { useState } from 'react';
import { DailySnapshot, DailyProgress } from '../types/habit';

interface HistoryViewProps {
  snapshots: DailySnapshot[];
  onDateSelect?: (date: string) => void;
  selectedDate?: string;
  dailyProgress?: DailyProgress;
}

type ViewMode = 'calendar' | 'list';

export function HistoryView({ 
  snapshots, 
  onDateSelect, 
  selectedDate, 
  dailyProgress 
}: HistoryViewProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  
  // Sort snapshots by date (most recent first)
  const sortedSnapshots = [...snapshots].sort((a, b) => 
    new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  // Get completion rate color
  const getCompletionColor = (rate: number) => {
    if (rate >= 90) return 'excellent';
    if (rate >= 75) return 'good';
    if (rate >= 50) return 'fair';
    if (rate >= 25) return 'poor';
    return 'very-poor';
  };

  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString('en-US', { 
        weekday: 'short', 
        month: 'short', 
        day: 'numeric' 
      });
    }
  };

  // Generate calendar view data
  const generateCalendarData = () => {
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    
    // Get first day of month and number of days
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    // Create calendar grid
    const calendarDays = [];
    
    // Add empty cells for days before month starts
    for (let i = 0; i < startingDayOfWeek; i++) {
      calendarDays.push(null);
    }
    
    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const dateString = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const snapshot = snapshots.find(s => s.date === dateString);
      calendarDays.push({
        day,
        date: dateString,
        snapshot
      });
    }
    
    return {
      monthName: firstDay.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      days: calendarDays
    };
  };

  const calendarData = generateCalendarData();

  if (snapshots.length === 0) {
    return (
      <div className="history-view">
        <div className="history-empty">
          <h3>No History Yet</h3>
          <p>Start completing habits to see your progress history!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="history-view">
      <div className="history-header">
        <h2 className="history-title">Progress History</h2>
        <div className="view-toggle">
          <button
            className={`toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
            onClick={() => setViewMode('list')}
          >
            List
          </button>
          <button
            className={`toggle-btn ${viewMode === 'calendar' ? 'active' : ''}`}
            onClick={() => setViewMode('calendar')}
          >
            Calendar
          </button>
        </div>
      </div>

      {viewMode === 'list' && (
        <div className="history-list">
          {sortedSnapshots.map(snapshot => (
            <div
              key={snapshot.id}
              className={`history-item ${selectedDate === snapshot.date ? 'selected' : ''}`}
              onClick={() => onDateSelect?.(snapshot.date)}
            >
              <div className="history-date">
                <span className="date-label">{formatDate(snapshot.date)}</span>
                <span className="date-full">{new Date(snapshot.date).toLocaleDateString()}</span>
              </div>
              
              <div className="history-stats">
                <div className="completion-bar">
                  <div 
                    className={`completion-fill ${getCompletionColor(snapshot.completionRate)}`}
                    style={{ width: `${snapshot.completionRate}%` }}
                  />
                </div>
                <span className="completion-text">
                  {snapshot.completedHabits}/{snapshot.totalHabits} ({Math.round(snapshot.completionRate)}%)
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {viewMode === 'calendar' && (
        <div className="history-calendar">
          <div className="calendar-header">
            <h3>{calendarData.monthName}</h3>
          </div>
          
          <div className="calendar-weekdays">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <div key={day} className="weekday">{day}</div>
            ))}
          </div>
          
          <div className="calendar-grid">
            {calendarData.days.map((dayData, index) => (
              <div
                key={index}
                className={`calendar-day ${dayData ? 'has-day' : 'empty'} ${
                  dayData?.snapshot ? getCompletionColor(dayData.snapshot.completionRate) : ''
                } ${selectedDate === dayData?.date ? 'selected' : ''}`}
                onClick={() => dayData && onDateSelect?.(dayData.date)}
              >
                {dayData && (
                  <>
                    <span className="day-number">{dayData.day}</span>
                    {dayData.snapshot && (
                      <div className="day-completion">
                        {Math.round(dayData.snapshot.completionRate)}%
                      </div>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {selectedDate && dailyProgress && (
        <div className="selected-day-details">
          <h3>Details for {formatDate(selectedDate)}</h3>
          <div className="day-summary">
            <p>
              Completed {dailyProgress.completedHabits} out of {dailyProgress.totalHabits} habits 
              ({Math.round(dailyProgress.completionRate)}%)
            </p>
          </div>
          
          <div className="day-habits">
            {dailyProgress.records.map(record => (
              <div key={record.id} className={`day-habit ${record.completedAt ? 'completed' : 'pending'}`}>
                <span className="habit-name">{record.habit?.title || 'Unknown Habit'}</span>
                {record.completedAt && (
                  <span className="completion-time">
                    {new Date(record.completedAt).toLocaleTimeString()}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}