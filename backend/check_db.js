require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  const users = await prisma.user.findMany({
    select: { id: true, email: true, name: true, role: true, createdAt: true }
  });
  const tractors = await prisma.tractor.findMany({
    include: { owner: { select: { id: true, name: true, email: true } } }
  });
  const bookings = await prisma.booking.findMany({
    include: {
      tractor: { select: { id: true, brand: true } },
      renter: { select: { id: true, name: true, email: true } }
    }
  });
  console.log(`Users (${users.length}):`, users);
  console.log(`Tractors (${tractors.length}):`, tractors);
  console.log(`Bookings (${bookings.length}):`, bookings);
}

check().finally(() => prisma.$disconnect());
