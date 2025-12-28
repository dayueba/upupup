import { Habit, DailyRecord, DailyProgress } from '../types/habit';

const API_BASE = '/api';

export const habitService = {
  // Habit management
  async getHabits(): Promise<Habit[]> {
    const response = await fetch(`${API_BASE}/habits`);
    if (!response.ok) {
      throw new Error('Failed to fetch habits');
    }
    const result = await response.json();
    return result.data;
  },

  async createHabit(habit: Omit<Habit, 'id'>): Promise<Habit> {
    const response = await fetch(`${API_BASE}/habits`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(habit),
    });
    if (!response.ok) {
      throw new Error('Failed to create habit');
    }
    const result = await response.json();
    return result.data;
  },

  async updateHabit(id: number, habit: Partial<Habit>): Promise<Habit> {
    const response = await fetch(`${API_BASE}/habits/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(habit),
    });
    if (!response.ok) {
      throw new Error('Failed to update habit');
    }
    const result = await response.json();
    return result.data;
  },

  async deleteHabit(id: number): Promise<void> {
    const response = await fetch(`${API_BASE}/habits/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      throw new Error('Failed to delete habit');
    }
  },

  // Daily records
  async getDailyRecords(date: string): Promise<DailyProgress> {
    const response = await fetch(`${API_BASE}/daily/${date}`);
    if (!response.ok) {
      throw new Error('Failed to fetch daily records');
    }
    const result = await response.json();
    return result.data;
  },

  async completeHabit(date: string, habitId: number): Promise<DailyRecord> {
    const response = await fetch(`${API_BASE}/daily/${date}/complete`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ habitId }),
    });
    if (!response.ok) {
      throw new Error('Failed to complete habit');
    }
    const result = await response.json();
    return result.data;
  },

  async uncompleteHabit(date: string, habitId: number): Promise<void> {
    const response = await fetch(`${API_BASE}/daily/${date}/complete`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ habitId }),
    });
    if (!response.ok) {
      throw new Error('Failed to uncomplete habit');
    }
  },

  // History
  async getHistory(): Promise<DailyProgress[]> {
    const response = await fetch(`${API_BASE}/history`);
    if (!response.ok) {
      throw new Error('Failed to fetch history');
    }
    const result = await response.json();
    return result.data;
  },

  async getHistoryByDate(date: string): Promise<DailyProgress> {
    const response = await fetch(`${API_BASE}/history/${date}`);
    if (!response.ok) {
      throw new Error('Failed to fetch history for date');
    }
    const result = await response.json();
    return result.data;
  },
};