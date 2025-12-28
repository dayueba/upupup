-- Initialize database for Daily Habit Tracker
-- This script runs automatically when the PostgreSQL container starts

-- Create extensions if needed
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- The database and user are already created by Docker environment variables
-- This script can be used for additional initialization if needed

-- Grant necessary permissions
GRANT ALL PRIVILEGES ON DATABASE daily_habit_tracker TO habit_user;

-- Log initialization
SELECT 'Daily Habit Tracker database initialized successfully' AS status;