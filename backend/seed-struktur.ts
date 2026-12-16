import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Data diekstrak dari bahan-baru/struktur.jpeg (dokumen resmi pengurus DPC)
// 6 pengurus inti: Ketua, Sekretaris, Wasek Internal, Wasek Program, Bendahara, Wabend
// 11 Wakil Ketua Bidang masuk grid Pengurus DPC biasa
const officials = [
  { name: 'H. Nuryanto', position: 'Ketua DPC PDI Perjuangan', isCore: true, imageUrl: '/ketua_dpc_nuryanto.jpg', quote: 'PDI Perjuangan bukan sekadar wadah politik, melainkan sebuah alat perjuangan bagi wong cilik. Kami berkomitmen terus bergerak secara solid dan mengedepankan gotong royong demi keadilan sosial bagi seluruh masyarakat Banjarnegara.' },
  { name: 'H. Marno', position: 'Sekretaris DPC PDI Perjuangan', isCore: true, imageUrl: '/sekretaris_dpc_marno.jpg', quote: null },
  { name: 'Retno Riya Setiana', position: 'Wakil Sekretaris Bidang Internal', isCore: true, imageUrl: null, quote: null },
  { name: 'Martiyani Eka Rahmawati', position: 'Wakil Sekretaris Bidang Program', isCore: true, imageUrl: null, quote: null },
  { name: 'Anwar, S.T', position: 'Bendahara DPC PDI Perjuangan', isCore: true, imageUrl: '/bendahara_dpc_anwar.jpg', quote: null },
  { name: 'Hj. Dyah Catur Sri Nurnaeni', position: 'Wakil Bendahara DPC PDI Perjuangan', isCore: true, imageUrl: null, quote: null },
  { name: 'Nuryanto, S.H', position: 'Wakil Ketua Bidang Kehormatan Partai, Ideologi dan Kaderisasi', isCore: false, imageUrl: null, quote: null },
  { name: 'Wahju Djatmika Al.Bs., S.E', position: 'Wakil Ketua Bidang Pemilu Legislatif dan Eksekutif', isCore: false, imageUrl: null, quote: null },
  { name: 'Endar Agus Triyono, S.M', position: 'Wakil Ketua Bidang Keanggotaan, Organisasi dan Sumber Daya', isCore: false, imageUrl: null, quote: null },
  { name: 'Ismawan Setya Handoko, S.E', position: 'Wakil Ketua Bidang Politik, Pemerintahan, Otonomi Daerah, Kebijakan Publik, Reformasi Birokrasi dan Reformasi Sistem Hukum Nasional', isCore: false, imageUrl: null, quote: null },
  { name: 'Layu Khotimatul Imtikhanah, S.H', position: 'Wakil Ketua Bidang Perekonomian, Kebudayaan dan Pendidikan', isCore: false, imageUrl: null, quote: null },
  { name: 'Tunggul Tri Wasono', position: 'Wakil Ketua Bidang Penanggulangan Bencana, Kesehatan, Perempuan dan Anak', isCore: false, imageUrl: null, quote: null },
  { name: 'Restu Sayekti', position: 'Wakil Ketua Bidang Industri, Perdagangan BUMN, Investasi Koperasi, UMKM, Ekonomi Kreatif dan Ekonomi Digital', isCore: false, imageUrl: null, quote: null },
  { name: 'Supriyadi, S.H', position: 'Wakil Ketua Bidang Tenaga Kerja, Jaminan Sosial, Hukum dan Advokasi', isCore: false, imageUrl: null, quote: null },
  { name: 'Wahyuningsih', position: 'Wakil Ketua Bidang Keagamaan dan Kepercayaan kepada Tuhan YME', isCore: false, imageUrl: null, quote: null },
  { name: 'Agus Prasetyo, S.Sos', position: 'Wakil Ketua Bidang Pariwisata, Pemuda dan Olahraga', isCore: false, imageUrl: null, quote: null },
  { name: 'Sunarko, S.P', position: 'Wakil Ketua Bidang Pertanian, Pangan, Lingkungan Hidup, Kelautan dan Perikanan', isCore: false, imageUrl: null, quote: null },
];

async function main() {
  await prisma.structure.deleteMany({});
  let i = 1;
  for (const o of officials) {
    await prisma.structure.create({
      data: {
        name: o.name,
        position: o.position,
        imageUrl: o.imageUrl,
        quote: o.quote,
        termLabel: 'Masa Bakti 2025 - 2030',
        isCore: o.isCore,
        order: i++,
      },
    });
  }
  console.log(`${officials.length} pengurus DPC berhasil di-seed (${officials.filter(o => o.isCore).length} inti + ${officials.filter(o => !o.isCore).length} wakil ketua bidang).`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
