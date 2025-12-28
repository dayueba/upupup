import { seedHabits } from './seedHabits.js';

async function main() {
  console.log('🌱 Starting database seeding...');
  console.log('This script will initialize the database with default habit data.');
  
  try {
    await seedHabits();
    console.log('✅ Database seeding completed successfully.');
  } catch (error) {
    console.error('❌ Database seeding failed:', error);
    
    // Provide helpful error messages
    if (error instanceof Error) {
      if (error.message.includes("Can't reach database server")) {
        console.error('\n💡 Troubleshooting tips:');
        console.error('1. Make sure PostgreSQL is running');
        console.error('2. Check your DATABASE_URL in .env file');
        console.error('3. Verify database credentials and connection');
        console.error('4. Run "npm run db:migrate" to ensure database schema is up to date');
      }
    }
    
    process.exit(1);
  }
}

main();