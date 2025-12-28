# Database Setup Guide

This guide explains how to set up and initialize the database for the Daily Habit Tracker application.

## Prerequisites

1. **Docker & Docker Compose**: Make sure Docker and Docker Compose are installed (recommended)
   - OR **PostgreSQL**: Install PostgreSQL manually if not using Docker
2. **Node.js**: Ensure Node.js and npm are installed
3. **Environment Variables**: Configure your `.env` file with the correct database connection

## Quick Start with Docker (Recommended)

### 1. Start Database with Docker
```bash
# Start PostgreSQL containers (development and test databases)
npm run docker:up

# Or use docker-compose directly
docker-compose up -d
```

### 2. Complete Database Setup
```bash
# One command to set up everything: start Docker, wait for DB, migrate, and seed
npm run db:setup
```

This will:
- Start PostgreSQL containers
- Wait for database to be ready
- Run database migrations
- Seed with 40 default habits

### 3. Verify Setup
```bash
# Check database logs
npm run docker:logs

# Validate habit data
cd backend && npm run validate:habits
```

## Environment Configuration

### For Docker Setup (Default)
The `.env` file is already configured for Docker. No changes needed:
```
DATABASE_URL="postgresql://habit_user:habit_password@localhost:5432/daily_habit_tracker"
TEST_DATABASE_URL="postgresql://habit_user:habit_password@localhost:5433/daily_habit_tracker_test"
```

### For Manual PostgreSQL Setup
1. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```

2. Update the `DATABASE_URL` in `.env` with your PostgreSQL credentials:
   ```
   DATABASE_URL="postgresql://your_user:your_password@localhost:5432/daily_habit_tracker"
   ```

## Database Initialization

### Option 1: Full Database Setup (Recommended)
Run the complete database initialization:
```bash
npm run db:init
```

This command will:
- Test database connection
- Verify schema is up to date
- Seed the database with 40 default scientifically-backed habits

### Option 2: Step-by-Step Setup

1. **Generate Prisma Client**:
   ```bash
   npm run db:generate
   ```

2. **Run Database Migrations**:
   ```bash
   npm run db:migrate
   ```

3. **Seed Default Habits**:
   ```bash
   npm run db:seed
   ```

## Default Habits

The application comes with 40 scientifically-backed default habits organized into categories:

- **Physical Health** (8 habits): Exercise, hydration, sleep, stretching, etc.
- **Mental Health** (8 habits): Meditation, journaling, reading, mindfulness, etc.
- **Social** (5 habits): Connecting with others, expressing gratitude, helping, etc.
- **Productivity** (6 habits): Planning, focus techniques, organization, etc.
- **Health** (5 habits): Hygiene, posture, eye care, hydration, etc.
- **Learning** (4 habits): Vocabulary, skill practice, educational content, etc.
- **Creativity** (3 habits): Creative thinking, art creation, exploration, etc.
- **Mindfulness** (3 habits): Nature observation, mindful eating, digital detox, etc.

Each habit includes:
- Title and description in Chinese
- Category classification
- Scientific source/research backing
- Default active status

## Verification

After running the seed script, you should see output similar to:
```
✅ Successfully seeded exactly 40 default habits as required.

Habits by category:
  physical: 8 habits
  mental: 8 habits
  social: 5 habits
  productivity: 6 habits
  health: 5 habits
  learning: 4 habits
  creativity: 3 habits
  mindfulness: 3 habits
```

## Docker Management

### Useful Docker Commands
```bash
# Start databases
npm run docker:up

# Stop databases
npm run docker:down

# View database logs
npm run docker:logs

# Reset databases (removes all data)
npm run docker:reset

# Check database status
docker-compose ps
```

### Database Access
```bash
# Connect to development database
docker-compose exec postgres psql -U habit_user -d daily_habit_tracker

# Connect to test database
docker-compose exec postgres psql -U habit_user -d daily_habit_tracker_test
```

## Troubleshooting

### Docker Issues
- Ensure Docker is running: `docker --version`
- Check container status: `docker-compose ps`
- View logs: `npm run docker:logs`
- Reset everything: `npm run docker:reset`

### Database Connection Issues
- Wait for database to be ready: `npm run db:wait`
- Check database credentials in `.env`
- Verify containers are running: `docker-compose ps`

### Schema Issues
- Run migrations: `cd backend && npm run db:migrate`
- Reset database: `cd backend && npx prisma migrate reset`

### Seed Issues
- Check if habits already exist (script will skip if found)
- Verify database schema is up to date
- Check for any constraint violations in the data

## Scripts Reference

### Root Level Scripts
- `npm run db:setup` - Complete setup: Docker + migrate + seed
- `npm run docker:up` - Start PostgreSQL containers
- `npm run docker:down` - Stop PostgreSQL containers
- `npm run docker:logs` - View database logs
- `npm run docker:reset` - Reset databases (removes all data)
- `npm run db:wait` - Wait for database to be ready

### Backend Scripts (run from backend/ directory)
- `npm run db:init` - Complete database initialization
- `npm run db:migrate` - Run database migrations
- `npm run db:generate` - Generate Prisma client
- `npm run db:seed` - Seed default habits only
- `npm run validate:habits` - Validate habit data
- `npx prisma studio` - Open Prisma Studio for database inspection
- `npx prisma migrate reset` - Reset database and re-run migrations

## Docker Compose Configuration

The `docker-compose.yml` provides:
- **Development Database**: PostgreSQL 15 on port 5432
- **Test Database**: PostgreSQL 15 on port 5433
- **Persistent Storage**: Data volumes for both databases
- **Health Checks**: Automatic readiness detection
- **Auto-restart**: Containers restart unless manually stopped