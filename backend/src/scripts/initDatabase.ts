import { PrismaClient } from '@prisma/client';
import { seedHabits } from './seedHabits.js';

const prisma = new PrismaClient();

async function initDatabase() {
  console.log('🚀 Initializing database...');
  
  try {
    // Test database connection
    console.log('Testing database connection...');
    await prisma.$connect();
    console.log('✅ Database connection successful.');

    // Check if database schema is up to date
    console.log('Checking database schema...');
    
    // Try to query the habits table to verify schema exists
    try {
      await prisma.habit.findFirst();
      console.log('✅ Database schema is ready.');
    } catch (error) {
      console.log('⚠️  Database schema may need migration.');
      console.log('Please run: npm run db:migrate');
      throw error;
    }

    // Seed default habits
    console.log('Seeding default habits...');
    await seedHabits();
    
    console.log('🎉 Database initialization completed successfully!');
    
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the initialization if this file is executed directly
if (require.main === module) {
  initDatabase()
    .then(() => {
      console.log('Database initialization completed.');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Database initialization failed:', error);
      process.exit(1);
    });
}

export { initDatabase };