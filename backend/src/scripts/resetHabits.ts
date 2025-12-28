import { PrismaClient } from '@prisma/client';
import { defaultHabits } from '../data/defaultHabits.js';

const prisma = new PrismaClient();

async function resetHabits() {
  console.log('Starting to reset default habits...');
  console.log(`Total habits to seed: ${defaultHabits.length}`);

  try {
    // Test database connection
    await prisma.$connect();
    console.log('Database connection established.');

    // Delete all existing default habits
    const deletedCount = await prisma.habit.deleteMany({
      where: { isDefault: true }
    });
    console.log(`Deleted ${deletedCount.count} existing default habits.`);

    // Insert new default habits
    console.log('Inserting new default habits...');
    const createdHabits = await prisma.habit.createMany({
      data: defaultHabits,
      skipDuplicates: true,
    });

    console.log(`Successfully seeded ${createdHabits.count} default habits.`);

    // Verify the total count
    const totalHabits = await prisma.habit.count({
      where: { isDefault: true }
    });
    console.log(`Total default habits in database: ${totalHabits}`);

    // Display summary by category
    const habitsByCategory = await prisma.habit.groupBy({
      by: ['category'],
      _count: {
        id: true,
      },
      where: {
        isDefault: true,
      },
    });

    console.log('\nHabits by category:');
    habitsByCategory.forEach(group => {
      console.log(`  ${group.category || 'uncategorized'}: ${group._count.id} habits`);
    });

    // Validate that we have exactly 56 habits as required
    if (totalHabits !== 56) {
      console.warn(`⚠️  Warning: Expected 56 habits but found ${totalHabits}`);
    } else {
      console.log('✅ Successfully reset to exactly 56 default habits as required.');
    }

  } catch (error) {
    console.error('Error resetting habits:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the reset function if this file is executed directly
if (require.main === module) {
  resetHabits()
    .then(() => {
      console.log('Habit reset completed successfully.');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Habit reset failed:', error);
      process.exit(1);
    });
}

export { resetHabits };