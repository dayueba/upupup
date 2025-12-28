"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedHabits = seedHabits;
const client_1 = require("@prisma/client");
const defaultHabits_js_1 = require("../data/defaultHabits.js");
const prisma = new client_1.PrismaClient();
async function seedHabits() {
    console.log('Starting to seed default habits...');
    try {
        const existingDefaultHabits = await prisma.habit.count({
            where: { isDefault: true }
        });
        if (existingDefaultHabits > 0) {
            console.log(`Found ${existingDefaultHabits} existing default habits. Skipping seed.`);
            return;
        }
        const createdHabits = await prisma.habit.createMany({
            data: defaultHabits_js_1.defaultHabits,
            skipDuplicates: true,
        });
        console.log(`Successfully seeded ${createdHabits.count} default habits.`);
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
    }
    catch (error) {
        console.error('Error seeding habits:', error);
        throw error;
    }
    finally {
        await prisma.$disconnect();
    }
}
if (import.meta.url === `file://${process.argv[1]}`) {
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
//# sourceMappingURL=seedHabits.js.map