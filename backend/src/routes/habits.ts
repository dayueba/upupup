import { Router, Request, Response } from 'express';
import { HabitService } from '../services/HabitService.js';
import { habitRepository } from '../lib/database.js';
import { CreateHabitRequest, UpdateHabitRequest, HabitFilter } from '../types/habit.js';
import { validateCreateHabit, validateUpdateHabit, validateHabitId } from '../utils/validation.js';

const router = Router();

// Initialize services
const habitService = new HabitService(habitRepository);

/**
 * GET /api/habits - 获取习惯列表
 * Query parameters:
 * - category: string (optional) - Filter by category
 * - isActive: boolean (optional) - Filter by active status
 * - isDefault: boolean (optional) - Filter by default status
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const filter: HabitFilter = {};
    
    if (req.query.category) {
      filter.category = req.query.category as any;
    }
    
    if (req.query.isActive !== undefined) {
      filter.isActive = req.query.isActive === 'true';
    }
    
    if (req.query.isDefault !== undefined) {
      filter.isDefault = req.query.isDefault === 'true';
    }

    const habits = await habitService.getAllHabits(filter);
    
    res.json({
      success: true,
      data: habits,
      count: habits.length
    });
  } catch (error) {
    console.error('Error fetching habits:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch habits',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * GET /api/habits/:id - 获取单个习惯
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const habitId = validateHabitId(req.params.id);
    
    const habit = await habitService.getHabit(habitId);
    
    if (!habit) {
      return res.status(404).json({
        success: false,
        error: 'Habit not found',
        message: `Habit with id ${habitId} does not exist`
      });
    }
    
    res.json({
      success: true,
      data: habit
    });
  } catch (error) {
    console.error('Error fetching habit:', error);
    
    if (error instanceof Error && error.message.includes('Invalid habit ID')) {
      return res.status(400).json({
        success: false,
        error: 'Invalid habit ID',
        message: error.message
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Failed to fetch habit',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * POST /api/habits - 创建自定义习惯
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const habitData: CreateHabitRequest = validateCreateHabit(req.body);
    
    const habit = await habitService.createHabit(habitData);
    
    res.status(201).json({
      success: true,
      data: habit,
      message: 'Habit created successfully'
    });
  } catch (error) {
    console.error('Error creating habit:', error);
    
    if (error instanceof Error && error.message.includes('validation')) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        message: error.message
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Failed to create habit',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * PUT /api/habits/:id - 更新习惯
 */
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const habitId = validateHabitId(req.params.id);
    const updateData: UpdateHabitRequest = validateUpdateHabit(req.body);
    
    const habit = await habitService.updateHabit(habitId, updateData);
    
    res.json({
      success: true,
      data: habit,
      message: 'Habit updated successfully'
    });
  } catch (error) {
    console.error('Error updating habit:', error);
    
    if (error instanceof Error) {
      if (error.message.includes('not found')) {
        return res.status(404).json({
          success: false,
          error: 'Habit not found',
          message: error.message
        });
      }
      
      if (error.message.includes('validation') || error.message.includes('Invalid habit ID')) {
        return res.status(400).json({
          success: false,
          error: 'Validation error',
          message: error.message
        });
      }
    }
    
    res.status(500).json({
      success: false,
      error: 'Failed to update habit',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * DELETE /api/habits/:id - 删除习惯
 */
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const habitId = validateHabitId(req.params.id);
    
    await habitService.deleteHabit(habitId);
    
    res.json({
      success: true,
      message: 'Habit deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting habit:', error);
    
    if (error instanceof Error) {
      if (error.message.includes('not found')) {
        return res.status(404).json({
          success: false,
          error: 'Habit not found',
          message: error.message
        });
      }
      
      if (error.message.includes('Cannot delete default habits')) {
        return res.status(400).json({
          success: false,
          error: 'Cannot delete default habit',
          message: error.message
        });
      }
      
      if (error.message.includes('Invalid habit ID')) {
        return res.status(400).json({
          success: false,
          error: 'Validation error',
          message: error.message
        });
      }
    }
    
    res.status(500).json({
      success: false,
      error: 'Failed to delete habit',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * PATCH /api/habits/:id/toggle - 切换习惯启用/禁用状态
 */
router.patch('/:id/toggle', async (req: Request, res: Response) => {
  try {
    const habitId = validateHabitId(req.params.id);
    
    const habit = await habitService.toggleHabitStatus(habitId);
    
    res.json({
      success: true,
      data: habit,
      message: `Habit ${habit.isActive ? 'activated' : 'deactivated'} successfully`
    });
  } catch (error) {
    console.error('Error toggling habit status:', error);
    
    if (error instanceof Error) {
      if (error.message.includes('not found')) {
        return res.status(404).json({
          success: false,
          error: 'Habit not found',
          message: error.message
        });
      }
      
      if (error.message.includes('Invalid habit ID')) {
        return res.status(400).json({
          success: false,
          error: 'Validation error',
          message: error.message
        });
      }
    }
    
    res.status(500).json({
      success: false,
      error: 'Failed to toggle habit status',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * GET /api/habits/categories/grouped - 获取按分类分组的习惯
 */
router.get('/categories/grouped', async (req: Request, res: Response) => {
  try {
    const groupedHabits = await habitService.getHabitsByCategory();
    
    res.json({
      success: true,
      data: groupedHabits
    });
  } catch (error) {
    console.error('Error fetching grouped habits:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch grouped habits',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;