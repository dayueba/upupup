import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';

// Import routes
import habitsRouter from './routes/habits.js';
import dailyRouter from './routes/daily.js';
import historyRouter from './routes/history.js';

// Import middleware
import { 
  errorHandler, 
  notFoundHandler, 
  requestTimeout,
  asyncHandler 
} from './middleware/errorHandler.js';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Security and parsing middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request timeout middleware
app.use(requestTimeout(30000)); // 30 seconds timeout

// Health check endpoint
app.get('/health', asyncHandler(async (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0',
    environment: process.env.NODE_ENV || 'development'
  });
}));

// API routes
app.use('/api/habits', habitsRouter);
app.use('/api/daily', dailyRouter);
app.use('/api/history', historyRouter);

// API info endpoint
app.get('/api', asyncHandler(async (req, res) => {
  res.json({
    success: true,
    message: 'Daily Habit Tracker API',
    version: '1.0.0',
    endpoints: {
      habits: '/api/habits',
      daily: '/api/daily',
      history: '/api/history',
      health: '/health'
    },
    documentation: 'See README.md for API documentation'
  });
}));

// 404 handler for unmatched routes
app.use(notFoundHandler);

// Global error handling middleware
app.use(errorHandler);

// Graceful shutdown handling
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  process.exit(0);
});

// Unhandled promise rejection handler
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Uncaught exception handler
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🔗 API endpoints: http://localhost:${PORT}/api`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
});

export default app;