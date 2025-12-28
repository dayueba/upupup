import { PrismaClient } from '@prisma/client';
import { defaultHabits } from '../data/defaultHabits.js';

const prisma = new PrismaClient();

async function seedHabits() {
  console.log('Starting to seed default habits...');
  console.log(`Total habits to seed: ${defaultHabits.length}`);

  try {
    // Test database connection
    await prisma.$connect();
    console.log('Database connection established.');

    // Check if default habits already exist
    const existingDefaultHabits = await prisma.habit.count({
      where: { isDefault: true }
    });

    if (existingDefaultHabits > 0) {
      console.log(`Found ${existingDefaultHabits} existing default habits. Skipping seed.`);
      
      // Display current summary by category
      const habitsByCategory = await prisma.habit.groupBy({
        by: ['category'],
        _count: {
          id: true,
        },
        where: {
          isDefault: true,
        },
      });

      console.log('\nCurrent habits by category:');
      habitsByCategory.forEach(group => {
        console.log(`  ${group.category || 'uncategorized'}: ${group._count.id} habits`);
      });
      
      return;
    }

    // Insert default habits
    console.log('Inserting default habits...');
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
      console.log('✅ Successfully seeded exactly 56 default habits as required.');
    }

  } catch (error) {
    console.error('Error seeding habits:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the seed function if this file is executed directly
if (require.main === module) {
  seedHabits()
    .then(() => {
      console.log('Habit seeding completed successfully.');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Habit seeding failed:', error);
      process.exit(1);
    });
}

export { seedHabits };