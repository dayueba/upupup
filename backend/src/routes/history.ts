import { Router, Request, Response } from 'express';
import { HistoryService } from '../services/HistoryService.js';
import { dailySnapshotRepository, dailyRecordRepository, habitRepository } from '../lib/database.js';
import { parseDate, parseDateRange, validateHabitId } from '../utils/validation.js';
import { subDays } from 'date-fns';

const router = Router();

// Initialize services
const historyService = new HistoryService(
  dailySnapshotRepository,
  dailyRecordRepository,
  habitRepository
);

/**
 * GET /api/history - 获取历史概览
 * Query parameters:
 * - startDate: string (optional) - Start date in YYYY-MM-DD format
 * - endDate: string (optional) - End date in YYYY-MM-DD format
 * - days: number (optional) - Number of recent days to fetch (default: 30)
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    let historyData;
    
    if (req.query.startDate && req.query.endDate) {
      // Date range specified
      const { startDate, endDate } = parseDateRange(
        req.query.startDate as string,
        req.query.endDate as string
      );
      
      historyData = await historyService.getHistoryOverview(startDate, endDate);
    } else if (req.query.days) {
      // Number of recent days specified
      const days = parseInt(req.query.days as string, 10);
      
      if (isNaN(days) || days < 1 || days > 365) {
        return res.status(400).json({
          success: false,
          error: 'Invalid days parameter',
          message: 'Days must be a number between 1 and 365'
        });
      }
      
      historyData = await historyService.getRecentHistory(days);
    } else {
      // Default: last 30 days
      historyData = await historyService.getRecentHistory(30);
    }
    
    res.json({
      success: true,
      data: historyData,
      count: historyData.length
    });
  } catch (error) {
    console.error('Error fetching history overview:', error);
    
    if (error instanceof Error && error.message.includes('Invalid date')) {
      return res.status(400).json({
        success: false,
        error: 'Invalid date format',
        message: 'Dates must be in YYYY-MM-DD format'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Failed to fetch history overview',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * GET /api/history/:date - 获取特定日期详情
 */
router.get('/:date', async (req: Request, res: Response) => {
  try {
    const date = parseDate(req.params.date);
    
    const historyDetail = await historyService.getHistoryForDate(date);
    
    if (!historyDetail) {
      return res.status(404).json({
        success: false,
        error: 'No data found',
        message: `No history data found for date ${req.params.date}`
      });
    }
    
    res.json({
      success: true,
      data: historyDetail
    });
  } catch (error) {
    console.error('Error fetching history detail:', error);
    
    if (error instanceof Error && error.message.includes('Invalid date')) {
      return res.status(400).json({
        success: false,
        error: 'Invalid date format',
        message: 'Date must be in YYYY-MM-DD format'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Failed to fetch history detail',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * POST /api/history/:date/snapshot - 创建每日快照
 */
router.post('/:date/snapshot', async (req: Request, res: Response) => {
  try {
    const date = parseDate(req.params.date);
    
    const snapshot = await historyService.createDailySnapshot(date);
    
    res.json({
      success: true,
      data: {
        id: snapshot.id,
        date: snapshot.date.toISOString().split('T')[0],
        totalHabits: snapshot.totalHabits,
        completedHabits: snapshot.completedHabits,
        completionRate: Number(snapshot.completionRate),
      },
      message: 'Daily snapshot created successfully'
    });
  } catch (error) {
    console.error('Error creating daily snapshot:', error);
    
    if (error instanceof Error && error.message.includes('Invalid date')) {
      return res.status(400).json({
        success: false,
        error: 'Invalid date format',
        message: 'Date must be in YYYY-MM-DD format'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Failed to create daily snapshot',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * PUT /api/history/:date/snapshot - 更新每日快照
 */
router.put('/:date/snapshot', async (req: Request, res: Response) => {
  try {
    const date = parseDate(req.params.date);
    
    const snapshot = await historyService.updateDailySnapshot(date);
    
    res.json({
      success: true,
      data: {
        id: snapshot.id,
        date: snapshot.date.toISOString().split('T')[0],
        totalHabits: snapshot.totalHabits,
        completedHabits: snapshot.completedHabits,
        completionRate: Number(snapshot.completionRate),
      },
      message: 'Daily snapshot updated successfully'
    });
  } catch (error) {
    console.error('Error updating daily snapshot:', error);
    
    if (error instanceof Error && error.message.includes('Invalid date')) {
      return res.status(400).json({
        success: false,
        error: 'Invalid date format',
        message: 'Date must be in YYYY-MM-DD format'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Failed to update daily snapshot',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * GET /api/history/stats/summary - 获取统计摘要
 * Query parameters:
 * - startDate: string (optional) - Start date in YYYY-MM-DD format
 * - endDate: string (optional) - End date in YYYY-MM-DD format
 * - days: number (optional) - Number of recent days (default: 30)
 */
router.get('/stats/summary', async (req: Request, res: Response) => {
  try {
    let startDate: Date;
    let endDate: Date;
    
    if (req.query.startDate && req.query.endDate) {
      const dateRange = parseDateRange(
        req.query.startDate as string,
        req.query.endDate as string
      );
      startDate = dateRange.startDate;
      endDate = dateRange.endDate;
    } else {
      const days = req.query.days ? parseInt(req.query.days as string, 10) : 30;
      
      if (isNaN(days) || days < 1 || days > 365) {
        return res.status(400).json({
          success: false,
          error: 'Invalid days parameter',
          message: 'Days must be a number between 1 and 365'
        });
      }
      
      endDate = new Date();
      startDate = subDays(endDate, days - 1);
    }
    
    const statistics = await historyService.getCompletionStatistics(startDate, endDate);
    
    res.json({
      success: true,
      data: statistics
    });
  } catch (error) {
    console.error('Error fetching completion statistics:', error);
    
    if (error instanceof Error && error.message.includes('Invalid date')) {
      return res.status(400).json({
        success: false,
        error: 'Invalid date format',
        message: 'Dates must be in YYYY-MM-DD format'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Failed to fetch completion statistics',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * GET /api/history/habits/:id/trends - 获取习惯趋势
 * Query parameters:
 * - days: number (optional) - Number of recent days (default: 30)
 */
router.get('/habits/:id/trends', async (req: Request, res: Response) => {
  try {
    const habitId = validateHabitId(req.params.id);
    const days = req.query.days ? parseInt(req.query.days as string, 10) : 30;
    
    if (isNaN(days) || days < 1 || days > 365) {
      return res.status(400).json({
        success: false,
        error: 'Invalid days parameter',
        message: 'Days must be a number between 1 and 365'
      });
    }
    
    const trends = await historyService.getHabitTrends(habitId, days);
    
    res.json({
      success: true,
      data: trends,
      count: trends.length
    });
  } catch (error) {
    console.error('Error fetching habit trends:', error);
    
    if (error instanceof Error && error.message.includes('Invalid habit ID')) {
      return res.status(400).json({
        success: false,
        error: 'Invalid habit ID',
        message: error.message
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Failed to fetch habit trends',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * GET /api/history/:date/categories - 获取分类统计
 */
router.get('/:date/categories', async (req: Request, res: Response) => {
  try {
    const date = parseDate(req.params.date);
    
    const categoryStats = await historyService.getCategoryStatistics(date);
    
    res.json({
      success: true,
      data: categoryStats
    });
  } catch (error) {
    console.error('Error fetching category statistics:', error);
    
    if (error instanceof Error && error.message.includes('Invalid date')) {
      return res.status(400).json({
        success: false,
        error: 'Invalid date format',
        message: 'Date must be in YYYY-MM-DD format'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Failed to fetch category statistics',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * POST /api/history/backfill - 回填缺失的快照
 * Body parameters:
 * - startDate: string - Start date in YYYY-MM-DD format
 * - endDate: string - End date in YYYY-MM-DD format
 */
router.post('/backfill', async (req: Request, res: Response) => {
  try {
    const { startDate, endDate } = parseDateRange(req.body.startDate, req.body.endDate);
    
    const snapshots = await historyService.backfillSnapshots(startDate, endDate);
    
    res.json({
      success: true,
      data: snapshots.map(snapshot => ({
        id: snapshot.id,
        date: snapshot.date.toISOString().split('T')[0],
        totalHabits: snapshot.totalHabits,
        completedHabits: snapshot.completedHabits,
        completionRate: Number(snapshot.completionRate),
      })),
      count: snapshots.length,
      message: `Backfilled ${snapshots.length} snapshots`
    });
  } catch (error) {
    console.error('Error backfilling snapshots:', error);
    
    if (error instanceof Error && error.message.includes('Invalid date')) {
      return res.status(400).json({
        success: false,
        error: 'Invalid date format',
        message: 'Dates must be in YYYY-MM-DD format'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Failed to backfill snapshots',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;