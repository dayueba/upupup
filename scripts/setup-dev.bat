@echo off
REM Daily Habit Tracker - Development Setup Script (Windows)
REM This script sets up the complete development environment

echo 🚀 Setting up Daily Habit Tracker development environment...

REM Check if Docker is running
docker info >nul 2>&1
if errorlevel 1 (
    echo ❌ Docker is not running. Please start Docker and try again.
    exit /b 1
)

echo ✅ Docker is running

REM Start databases
echo 📦 Starting PostgreSQL databases...
call npm run docker:up

REM Wait for databases to be ready
echo ⏳ Waiting for databases to be ready...
call npm run db:wait

REM Install dependencies
echo 📥 Installing dependencies...
call npm install

REM Generate Prisma client
echo 🔧 Generating Prisma client...
cd backend
call npm run db:generate

REM Run migrations
echo 🗄️  Running database migrations...
call npm run db:migrate

REM Seed database
echo 🌱 Seeding database with default habits...
call npm run db:seed

REM Validate setup
echo ✅ Validating setup...
call npm run validate:habits

cd ..

echo.
echo 🎉 Development environment setup complete!
echo.
echo 📋 Next steps:
echo   1. Start the development servers: npm run dev
echo   2. Open http://localhost:3000 for frontend
echo   3. API available at http://localhost:3001
echo   4. View database: cd backend ^&^& npx prisma studio
echo.
echo 🐳 Docker commands:
echo   - View logs: npm run docker:logs
echo   - Stop databases: npm run docker:down
echo   - Reset databases: npm run docker:reset
echo.