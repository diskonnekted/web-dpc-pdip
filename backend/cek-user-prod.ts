import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({ select: { id: true, username: true, name: true, role: true, avatar: true } });
  console.log(JSON.stringify(users, null, 1));
}

main().catch(console.error).finally(() => prisma.$disconnect());
