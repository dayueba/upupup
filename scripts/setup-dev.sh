#!/bin/bash

# Daily Habit Tracker - Development Setup Script
# This script sets up the complete development environment

set -e

echo "🚀 Setting up Daily Habit Tracker development environment..."

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker and try again."
    exit 1
fi

echo "✅ Docker is running"

# Start databases
echo "📦 Starting PostgreSQL databases..."
npm run docker:up

# Wait for databases to be ready
echo "⏳ Waiting for databases to be ready..."
npm run db:wait

# Install dependencies
echo "📥 Installing dependencies..."
npm install

# Generate Prisma client
echo "🔧 Generating Prisma client..."
cd backend && npm run db:generate

# Run migrations
echo "🗄️  Running database migrations..."
npm run db:migrate

# Seed database
echo "🌱 Seeding database with default habits..."
npm run db:seed

# Validate setup
echo "✅ Validating setup..."
npm run validate:habits

cd ..

echo ""
echo "🎉 Development environment setup complete!"
echo ""
echo "📋 Next steps:"
echo "  1. Start the development servers: npm run dev"
echo "  2. Open http://localhost:3000 for frontend"
echo "  3. API available at http://localhost:3001"
echo "  4. View database: cd backend && npx prisma studio"
echo ""
echo "🐳 Docker commands:"
echo "  - View logs: npm run docker:logs"
echo "  - Stop databases: npm run docker:down"
echo "  - Reset databases: npm run docker:reset"
echo ""