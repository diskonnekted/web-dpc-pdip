import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const categories = ['Berita', 'Kegiatan DPC', 'Siaran Pers', 'Opini'];

async function main() {
  for (const name of categories) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const existing = await prisma.category.findFirst({ where: { OR: [{ name }, { slug }] } });
    if (!existing) {
      await prisma.category.create({ data: { name, slug } });
      console.log(`kategori dibuat: ${name}`);
    } else {
      console.log(`kategori sudah ada: ${name}`);
    }
  }
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
