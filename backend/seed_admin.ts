import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const username = 'admin';
  const plainPassword = 'password123'; // Ganti password jika diperlukan

  const existingAdmin = await prisma.user.findUnique({
    where: { username }
  });

  if (existingAdmin) {
    // Pastikan role user admin utama tetap 'admin'
    if (existingAdmin.role !== 'admin') {
      await prisma.user.update({ where: { id: existingAdmin.id }, data: { role: 'admin' } });
      console.log(`Role user '${username}' diperbarui menjadi 'admin'.`);
    } else {
      console.log(`User '${username}' sudah ada di database.`);
    }
    return;
  }

  const hashedPassword = await bcrypt.hash(plainPassword, 10);

  const admin = await prisma.user.create({
    data: {
      username,
      password: hashedPassword,
      name: 'Administrator',
      role: 'admin',
    },
  });

  console.log(`Berhasil membuat user admin!`);
  console.log(`Username: ${admin.username}`);
  console.log(`Password: ${plainPassword}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
