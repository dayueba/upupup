"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const seedHabits_js_1 = require("./seedHabits.js");
async function main() {
    console.log('Starting database seeding...');
    try {
        await (0, seedHabits_js_1.seedHabits)();
        console.log('Database seeding completed successfully.');
    }
    catch (error) {
        console.error('Database seeding failed:', error);
        process.exit(1);
    }
}
main();
//# sourceMappingURL=seed.js.map