import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const FRAKSI_MEMBERS = [
  { name: 'Ismawan Setya Handoko, SE', position: 'Ketua', isFeatured: true },
  { name: 'Wahju Djatmika, al. bs. A.Md', position: 'Wakil Ketua' },
  { name: 'H. Didi Sunaryo', position: 'Sekretaris' },
  { name: 'H. Anwar, ST', position: 'Anggota' },
  { name: 'Hj. Diah Catur Sri Nurnaeni', position: 'Anggota' },
  { name: 'H. Marno', position: 'Anggota' },
  { name: 'Purwono', position: 'Anggota' },
];

async function main() {
  const count = await prisma.fraksiMember.count();
  if (count > 0) {
    console.log(`FraksiMember sudah berisi ${count} data, seed dilewati.`);
    return;
  }
  for (let i = 0; i < FRAKSI_MEMBERS.length; i++) {
    const m = FRAKSI_MEMBERS[i];
    await prisma.fraksiMember.create({
      data: {
        name: m.name,
        position: m.position,
        imageUrl: null,
        order: i + 1,
        quote: null,
        termLabel: 'Masa Jabatan 2024 - 2029',
        isFeatured: !!m.isFeatured,
      },
    });
  }
  console.log(`Seed fraksi selesai: ${FRAKSI_MEMBERS.length} data.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
