require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  try {
    const [userCount, tractorCount, bookingCount] = await Promise.all([
      prisma.user.count(),
      prisma.tractor.count(),
      prisma.booking.count()
    ]);
    console.log('Prisma connection OK:', { userCount, tractorCount, bookingCount });
  } catch (e) {
    console.error('Prisma Error Message:', e.message);
    console.error('Prisma Error Code:', e.code);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

run();
