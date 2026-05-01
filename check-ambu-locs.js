const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
p.ambulance.findMany({
  select: { id: true, vehicleNumber: true, status: true, isActive: true, currentLatitude: true, currentLongitude: true },
  take: 30
}).then(r => console.log(JSON.stringify(r, null, 2)))
  .catch(console.error)
  .finally(() => p.$disconnect());
