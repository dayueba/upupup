"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HabitService = void 0;
class HabitService {
    habitRepository;
    constructor(habitRepository) {
        this.habitRepository = habitRepository;
    }
    async createHabit(request) {
        const habitData = {
            title: request.title,
            description: request.description || null,
            category: request.category || null,
            scientificSource: request.scientificSource || null,
            isDefault: false,
            isActive: true,
        };
        const habit = await this.habitRepository.create(habitData);
        return this.toHabitResponse(habit);
    }
    async getHabit(id) {
        const habit = await this.habitRepository.findById(id);
        return habit ? this.toHabitResponse(habit) : null;
    }
    async getAllHabits(filter) {
        const habits = await this.habitRepository.findAll(filter);
        return habits.map(habit => this.toHabitResponse(habit));
    }
    async getActiveHabits() {
        const habits = await this.habitRepository.findActive();
        return habits.map(habit => this.toHabitResponse(habit));
    }
    async updateHabit(id, request) {
        const exists = await this.habitRepository.exists(id);
        if (!exists) {
            throw new Error(`Habit with id ${id} not found`);
        }
        const habit = await this.habitRepository.update(id, request);
        return this.toHabitResponse(habit);
    }
    async deleteHabit(id) {
        const exists = await this.habitRepository.exists(id);
        if (!exists) {
            throw new Error(`Habit with id ${id} not found`);
        }
        const habit = await this.habitRepository.findById(id);
        if (habit?.isDefault) {
            throw new Error('Cannot delete default habits');
        }
        await this.habitRepository.delete(id);
    }
    async toggleHabitStatus(id) {
        const habit = await this.habitRepository.findById(id);
        if (!habit) {
            throw new Error(`Habit with id ${id} not found`);
        }
        const updatedHabit = await this.habitRepository.update(id, {
            isActive: !habit.isActive
        });
        return this.toHabitResponse(updatedHabit);
    }
    async getHabitsByCategory() {
        const habits = await this.habitRepository.findActive();
        const grouped = {};
        habits.forEach(habit => {
            const category = habit.category || 'uncategorized';
            if (!grouped[category]) {
                grouped[category] = [];
            }
            grouped[category].push(this.toHabitResponse(habit));
        });
        return grouped;
    }
    toHabitResponse(habit) {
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
exports.HabitService = HabitService;
//# sourceMappingURL=HabitService.js.map