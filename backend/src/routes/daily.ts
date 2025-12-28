import { Router, Request, Response } from 'express';
import { DailyRecordService } from '../services/DailyRecordService.js';
import { dailyRecordRepository, habitRepository } from '../lib/database.js';
import { parseDate, validateHabitId, validateCompleteHabit } from '../utils/validation.js';

const router = Router();

// Initialize services
const dailyRecordService = new DailyRecordService(dailyRecordRepository, habitRepository);

/**
 * GET /api/daily/:date - 获取每日记录
 * Returns the daily progress for a specific date
 */
router.get('/:date', async (req: Request, res: Response) => {
  try {
    const date = parseDate(req.params.date);
    
    const dailyProgress = await dailyRecordService.getDailyProgress(date);
    
    res.json({
      success: true,
      data: dailyProgress
    });
  } catch (error) {
    console.error('Error fetching daily records:', error);
    
    if (error instanceof Error && error.message.includes('Invalid date')) {
      return res.status(400).json({
        success: false,
        error: 'Invalid date format',
        message: 'Date must be in YYYY-MM-DD format'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Failed to fetch daily records',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * POST /api/daily/:date/complete - 标记完成
 * Mark a habit as completed for a specific date
 */
router.post('/:date/complete', async (req: Request, res: Response) => {
  try {
    const date = parseDate(req.params.date);
    const { habitId } = validateCompleteHabit(req.body);
    
    const record = await dailyRecordService.markHabitCompleted(date, habitId);
    
    res.json({
      success: true,
      data: record,
      message: 'Habit marked as completed'
    });
  } catch (error) {
    console.error('Error marking habit as completed:', error);
    
    if (error instanceof Error) {
      if (error.message.includes('Invalid date')) {
        return res.status(400).json({
          success: false,
          error: 'Invalid date format',
          message: 'Date must be in YYYY-MM-DD format'
        });
      }
      
      if (error.message.includes('not found')) {
        return res.status(404).json({
          success: false,
          error: 'Habit not found',
          message: error.message
        });
      }
      
      if (error.message.includes('not active')) {
        return res.status(400).json({
          success: false,
          error: 'Habit not active',
          message: error.message
        });
      }
      
      if (error.message.includes('validation')) {
        return res.status(400).json({
          success: false,
          error: 'Validation error',
          message: error.message
        });
      }
    }
    
    res.status(500).json({
      success: false,
      error: 'Failed to mark habit as completed',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * DELETE /api/daily/:date/complete - 取消完成
 * Mark a habit as incomplete for a specific date
 */
router.delete('/:date/complete', async (req: Request, res: Response) => {
  try {
    const date = parseDate(req.params.date);
    const { habitId } = validateCompleteHabit(req.body);
    
    const record = await dailyRecordService.markHabitIncomplete(date, habitId);
    
    res.json({
      success: true,
      data: record,
      message: 'Habit marked as incomplete'
    });
  } catch (error) {
    console.error('Error marking habit as incomplete:', error);
    
    if (error instanceof Error) {
      if (error.message.includes('Invalid date')) {
        return res.status(400).json({
          success: false,
          error: 'Invalid date format',
          message: 'Date must be in YYYY-MM-DD format'
        });
      }
      
      if (error.message.includes('not found')) {
        return res.status(404).json({
          success: false,
          error: 'Habit not found',
          message: error.message
        });
      }
      
      if (error.message.includes('validation')) {
        return res.status(400).json({
          success: false,
          error: 'Validation error',
          message: error.message
        });
      }
    }
    
    res.status(500).json({
      success: false,
      error: 'Failed to mark habit as incomplete',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * PATCH /api/daily/:date/toggle - 切换完成状态
 * Toggle completion status of a habit for a specific date
 */
router.patch('/:date/toggle', async (req: Request, res: Response) => {
  try {
    const date = parseDate(req.params.date);
    const { habitId } = validateCompleteHabit(req.body);
    
    const record = await dailyRecordService.toggleHabitCompletion(date, habitId);
    
    res.json({
      success: true,
      data: record,
      message: 'Habit completion status toggled'
    });
  } catch (error) {
    console.error('Error toggling habit completion:', error);
    
    if (error instanceof Error) {
      if (error.message.includes('Invalid date')) {
        return res.status(400).json({
          success: false,
          error: 'Invalid date format',
          message: 'Date must be in YYYY-MM-DD format'
        });
      }
      
      if (error.message.includes('not found')) {
        return res.status(404).json({
          success: false,
          error: 'Habit not found',
          message: error.message
        });
      }
      
      if (error.message.includes('not active')) {
        return res.status(400).json({
          success: false,
          error: 'Habit not active',
          message: error.message
        });
      }
      
      if (error.message.includes('validation')) {
        return res.status(400).json({
          success: false,
          error: 'Validation error',
          message: error.message
        });
      }
    }
    
    res.status(500).json({
      success: false,
      error: 'Failed to toggle habit completion',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * POST /api/daily/:date/generate - 生成每日任务列表
 * Generate daily task list for a specific date
 */
router.post('/:date/generate', async (req: Request, res: Response) => {
  try {
    const date = parseDate(req.params.date);
    
    const dailyProgress = await dailyRecordService.generateDailyTaskList(date);
    
    res.json({
      success: true,
      data: dailyProgress,
      message: 'Daily task list generated'
    });
  } catch (error) {
    console.error('Error generating daily task list:', error);
    
    if (error instanceof Error && error.message.includes('Invalid date')) {
      return res.status(400).json({
        success: false,
        error: 'Invalid date format',
        message: 'Date must be in YYYY-MM-DD format'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Failed to generate daily task list',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * POST /api/daily/:date/reset - 重置每日任务
 * Reset tasks for a new day
 */
router.post('/:date/reset', async (req: Request, res: Response) => {
  try {
    const date = parseDate(req.params.date);
    
    const dailyProgress = await dailyRecordService.resetTasksForNewDay(date);
    
    res.json({
      success: true,
      data: dailyProgress,
      message: 'Daily tasks reset for new day'
    });
  } catch (error) {
    console.error('Error resetting daily tasks:', error);
    
    if (error instanceof Error && error.message.includes('Invalid date')) {
      return res.status(400).json({
        success: false,
        error: 'Invalid date format',
        message: 'Date must be in YYYY-MM-DD format'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Failed to reset daily tasks',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * GET /api/daily/:date/stats - 获取完成统计
 * Get completion statistics for a specific date
 */
router.get('/:date/stats', async (req: Request, res: Response) => {
  try {
    const date = parseDate(req.params.date);
    
    const stats = await dailyRecordService.getCompletionStats(date);
    
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Error fetching completion stats:', error);
    
    if (error instanceof Error && error.message.includes('Invalid date')) {
      return res.status(400).json({
        success: false,
        error: 'Invalid date format',
        message: 'Date must be in YYYY-MM-DD format'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Failed to fetch completion stats',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;