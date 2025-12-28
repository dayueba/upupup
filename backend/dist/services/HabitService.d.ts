import { HabitRepository } from '../models/HabitRepository.js';
import { CreateHabitRequest, UpdateHabitRequest, HabitFilter, HabitResponse } from '../types/habit.js';
export declare class HabitService {
    private habitRepository;
    constructor(habitRepository: HabitRepository);
    createHabit(request: CreateHabitRequest): Promise<HabitResponse>;
    getHabit(id: number): Promise<HabitResponse | null>;
    getAllHabits(filter?: HabitFilter): Promise<HabitResponse[]>;
    getActiveHabits(): Promise<HabitResponse[]>;
    updateHabit(id: number, request: UpdateHabitRequest): Promise<HabitResponse>;
    deleteHabit(id: number): Promise<void>;
    toggleHabitStatus(id: number): Promise<HabitResponse>;
    getHabitsByCategory(): Promise<Record<string, HabitResponse[]>>;
    private toHabitResponse;
}
//# sourceMappingURL=HabitService.d.ts.map