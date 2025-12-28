# Daily Habit Tracker

A web application for tracking daily habits with a focus on building positive routines without carrying over incomplete tasks to the next day.

## Project Structure

This is a monorepo with separate frontend and backend applications:

```
├── frontend/          # React + TypeScript frontend
├── backend/           # Node.js + Express + TypeScript backend
├── package.json       # Root package.json with workspace configuration
└── README.md
```

## Technology Stack

### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Testing**: Vitest + Testing Library
- **Property Testing**: fast-check
- **Linting**: ESLint + Prettier

### Backend
- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL with Prisma ORM
- **Testing**: Jest + fast-check
- **Linting**: ESLint + Prettier

## Getting Started

### Prerequisites
- Node.js (v18 or higher)
- Docker & Docker Compose (recommended)
- npm or yarn

### Quick Setup with Docker (Recommended)

1. **One-command setup**:
```bash
# Linux/Mac
chmod +x scripts/setup-dev.sh && ./scripts/setup-dev.sh

# Windows
scripts\setup-dev.bat
```

This will:
- Start PostgreSQL databases in Docker
- Install all dependencies
- Run database migrations
- Seed with 40 default scientifically-backed habits
- Validate the setup

2. **Start development servers**:
```bash
npm run dev
```

### Manual Setup (Alternative)

1. Install dependencies:
```bash
npm install
```

2. Set up database with Docker:
```bash
# Start PostgreSQL containers
npm run docker:up

# Complete database setup
npm run db:setup
```

3. Or set up your own PostgreSQL:
```bash
# Copy and edit environment file
cp backend/.env.example backend/.env
# Edit backend/.env with your database connection

# Run migrations and seed
cd backend
npm run db:migrate
npm run db:seed
```

### Development

Start both frontend and backend in development mode:
```bash
npm run dev
```

Or run them separately:
```bash
# Backend (runs on port 3001)
npm run dev:backend

# Frontend (runs on port 3000)
npm run dev:frontend
```

### Docker Management

```bash
# Start databases
npm run docker:up

# Stop databases
npm run docker:down

# View database logs
npm run docker:logs

# Reset databases (removes all data)
npm run docker:reset

# Access database directly
docker-compose exec postgres psql -U habit_user -d daily_habit_tracker
```

### Testing

Run all tests:
```bash
npm test
```

Run tests for specific workspace:
```bash
npm run test:frontend
npm run test:backend
```

### Linting

Run linting for all workspaces:
```bash
npm run lint
```

Fix linting issues:
```bash
npm run lint:frontend -- --fix
npm run lint:backend -- --fix
```

### Building

Build both applications:
```bash
npm run build
```

Build specific workspace:
```bash
npm run build:frontend
npm run build:backend
```

## Project Features

- **Daily Reset**: Fresh task list every day without carrying over incomplete tasks
- **Habit Management**: Pre-loaded scientific-backed habits + custom habit creation
- **Progress Tracking**: Visual feedback and completion status
- **History View**: Calendar and list views of past completion records
- **Offline Support**: Local caching with sync capabilities
- **Responsive Design**: Mobile-first responsive interface

## API Endpoints

### Habits
- `GET /api/habits` - Get all available habits
- `POST /api/habits` - Create custom habit
- `PUT /api/habits/:id` - Update habit
- `DELETE /api/habits/:id` - Delete habit

### Daily Records
- `GET /api/daily/:date` - Get daily records for date
- `POST /api/daily/:date/complete` - Mark habit as complete
- `DELETE /api/daily/:date/complete` - Unmark habit completion

### History
- `GET /api/history` - Get history overview
- `GET /api/history/:date` - Get specific date details

## Database Schema

The application uses three main tables:
- `habits` - Habit definitions and metadata
- `daily_records` - Individual completion records
- `daily_snapshots` - Daily summary snapshots

## Testing Strategy

The project uses a dual testing approach:
- **Unit Tests**: Specific examples and edge cases
- **Property-Based Tests**: Universal properties across all inputs

Property-based tests use fast-check library and run 100+ iterations to ensure comprehensive coverage.

## Contributing

1. Follow the existing code style (ESLint + Prettier)
2. Write tests for new functionality
3. Ensure all tests pass before submitting
4. Update documentation as needed

## License

MIT License