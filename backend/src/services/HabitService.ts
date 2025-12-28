import { HabitRepository } from '../models/HabitRepository.js';
import { 
  Habit, 
  CreateHabitRequest, 
  UpdateHabitRequest, 
  HabitFilter,
  HabitResponse,
  CreateHabitData 
} from '../types/habit.js';

export class HabitService {
  constructor(private habitRepository: HabitRepository) {}

  async createHabit(request: CreateHabitRequest): Promise<HabitResponse> {
    // Validate input data
    if (!request.title || request.title.trim().length === 0) {
      throw new Error('Title is required and cannot be empty');
    }
    
    if (request.title.length > 255) {
      throw new Error('Title cannot exceed 255 characters');
    }
    
    if (request.description && request.description.length > 1000) {
      throw new Error('Description cannot exceed 1000 characters');
    }
    
    if (request.scientificSource && request.scientificSource.length > 500) {
      throw new Error('Scientific source cannot exceed 500 characters');
    }

    const habitData: CreateHabitData = {
      title: request.title,
      description: request.description || null,
      category: request.category || null,
      scientificSource: request.scientificSource || null,
      isDefault: false, // Custom habits are never default
      isActive: true,   // New habits are active by default
    };

    const habit = await this.habitRepository.create(habitData);
    return this.toHabitResponse(habit);
  }

  async getHabit(id: number): Promise<HabitResponse | null> {
    const habit = await this.habitRepository.findById(id);
    return habit ? this.toHabitResponse(habit) : null;
  }

  async getAllHabits(filter?: HabitFilter): Promise<HabitResponse[]> {
    const habits = await this.habitRepository.findAll(filter);
    return habits.map(habit => this.toHabitResponse(habit));
  }

  async getActiveHabits(): Promise<HabitResponse[]> {
    const habits = await this.habitRepository.findActive();
    return habits.map(habit => this.toHabitResponse(habit));
  }

  async updateHabit(id: number, request: UpdateHabitRequest): Promise<HabitResponse> {
    // Check if habit exists
    const exists = await this.habitRepository.exists(id);
    if (!exists) {
      throw new Error(`Habit with id ${id} not found`);
    }

    const habit = await this.habitRepository.update(id, request);
    return this.toHabitResponse(habit);
  }

  async deleteHabit(id: number): Promise<void> {
    // Check if habit exists
    const exists = await this.habitRepository.exists(id);
    if (!exists) {
      throw new Error(`Habit with id ${id} not found`);
    }

    // Check if it's a default habit (cannot be deleted)
    const habit = await this.habitRepository.findById(id);
    if (habit?.isDefault) {
      throw new Error('Cannot delete default habits');
    }

    await this.habitRepository.delete(id);
  }

  async toggleHabitStatus(id: number): Promise<HabitResponse> {
    const habit = await this.habitRepository.findById(id);
    if (!habit) {
      throw new Error(`Habit with id ${id} not found`);
    }

    const updatedHabit = await this.habitRepository.update(id, {
      isActive: !habit.isActive
    });

    return this.toHabitResponse(updatedHabit);
  }

  async getHabitsByCategory(): Promise<Record<string, HabitResponse[]>> {
    const habits = await this.habitRepository.findActive();
    const grouped: Record<string, HabitResponse[]> = {};

    habits.forEach(habit => {
      const category = habit.category || 'uncategorized';
      if (!grouped[category]) {
        grouped[category] = [];
      }
      grouped[category].push(this.toHabitResponse(habit));
    });

    return grouped;
  }

  private toHabitResponse(habit: Habit): HabitResponse {
    return {
      id: habit.id,
      title: habit.title,
      description: habit.description,
      category: habit.category,
      scientificSource: habit.scientificSource,
      isDefault: habit.isDefault,
      isActive: habit.isActive,
    };
  }
}