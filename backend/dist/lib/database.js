"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = exports.dailySnapshotRepository = exports.dailyRecordRepository = exports.habitRepository = void 0;
const client_1 = require("@prisma/client");
const index_js_1 = require("../models/index.js");
const prisma = globalThis.__prisma || new client_1.PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});
exports.prisma = prisma;
if (process.env.NODE_ENV === 'development') {
    globalThis.__prisma = prisma;
}
exports.habitRepository = new index_js_1.HabitRepository(prisma);
exports.dailyRecordRepository = new index_js_1.DailyRecordRepository(prisma);
exports.dailySnapshotRepository = new index_js_1.DailySnapshotRepository(prisma);
//# sourceMappingURL=database.js.map