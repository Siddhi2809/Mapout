const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

(async () => {
    await prisma.$executeRawUnsafe(
        `TRUNCATE TABLE "ProductionOrder", "BOMItem", "BOM", "AdminTask" RESTART IDENTITY CASCADE;`
    );
    console.log('Cleared ProductionOrder, BOMItem, BOM, and AdminTask tables.');
    await prisma.$disconnect();
})();

