import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  // Role default schema lama = 'kader' → blokir dashboard. Promosikan user admin ke role admin.
  const r = await prisma.user.updateMany({
    where: { username: { in: ['admin', 'admin_baru'] } },
    data: { role: 'admin' },
  });
  console.log(`promosi: ${r.count} user menjadi admin`);
  const users = await prisma.user.findMany({ select: { id: true, username: true, role: true } });
  console.log(JSON.stringify(users));
}

main().catch(console.error).finally(() => prisma.$disconnect());
