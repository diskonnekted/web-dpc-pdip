import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Nilai default cms_kontak — harus sama dengan DEFAULT_CONTENT.cms_kontak
// di frontend/src/content/defaultContent.ts
const CMS_KONTAK = {
  address: 'Jl. Letnan Karjono No 21, Parakancanggah Banjarnegara Jawa Tengah - Indonesia',
  email: 'sekretariat@pdip-banjarnegara.id',
  phone: '(0286) 592707',
  wa: '',
  mapCoords: '-7.3909213069062,109.70636000185057',
};

const KEY = 'cms_kontak';

async function main() {
  const existing = await prisma.setting.findUnique({ where: { key: KEY } });
  if (existing) {
    console.log(`Setting ${KEY} sudah ada, seed dilewati.`);
    return;
  }
  await prisma.setting.create({
    data: { key: KEY, value: JSON.stringify(CMS_KONTAK) },
  });
  console.log(`Setting ${KEY} berhasil di-seed ke database.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
