"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HabitRepository = void 0;
class HabitRepository {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async create(data) {
        return this.prisma.habit.create({
            data: {
                title: data.title,
                description: data.description,
                category: data.category,
                scientificSource: data.scientificSource,
                isDefault: data.isDefault,
                isActive: data.isActive,
            },
        });
    }
    async findById(id) {
        return this.prisma.habit.findUnique({
            where: { id },
        });
    }
    async findByIdWithRecords(id) {
        return this.prisma.habit.findUnique({
            where: { id },
            include: {
                dailyRecords: {
                    orderBy: { date: 'desc' },
                    take: 30,
                },
            },
        });
    }
    async findAll(filter) {
        const where = {};
        if (filter?.category) {
            where.category = filter.category;
        }
        if (filter?.isActive !== undefined) {
            where.isActive = filter.isActive;
        }
        if (filter?.isDefault !== undefined) {
            where.isDefault = filter.isDefault;
        }
        return this.prisma.habit.findMany({
            where,
            orderBy: [
                { isDefault: 'desc' },
                { createdAt: 'asc' },
            ],
        });
    }
    async findActive() {
        return this.prisma.habit.findMany({
            where: { isActive: true },
            orderBy: [
                { isDefault: 'desc' },
                { createdAt: 'asc' },
            ],
        });
    }
    async update(id, data) {
        return this.prisma.habit.update({
            where: { id },
            data: {
                ...(data.title && { title: data.title }),
                ...(data.description !== undefined && { description: data.description }),
                ...(data.category !== undefined && { category: data.category }),
                ...(data.scientificSource !== undefined && { scientificSource: data.scientificSource }),
                ...(data.isActive !== undefined && { isActive: data.isActive }),
            },
        });
    }
    async delete(id) {
        return this.prisma.habit.delete({
            where: { id },
        });
    }
    async exists(id) {
        const count = await this.prisma.habit.count({
            where: { id },
        });
        return count > 0;
    }
    async countByCategory() {
        const result = await this.prisma.habit.groupBy({
            by: ['category'],
            _count: {
                id: true,
            },
            where: {
                isActive: true,
            },
        });
        return result.reduce((acc, item) => {
            acc[item.category || 'uncategorized'] = item._count.id;
            return acc;
        }, {});
    }
}
exports.HabitRepository = HabitRepository;
//# sourceMappingURL=HabitRepository.js.map