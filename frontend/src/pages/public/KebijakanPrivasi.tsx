import { useEffect, type ReactNode } from 'react';

const TERBARU = '10 Desember 2026';

const Section = ({ no, title, children }: { no: number; title: string; children: ReactNode }) => (
  <div className="mb-10">
    <h2 className="flex items-start gap-3 text-xl font-bold text-brand-dark mb-3">
      <span className="shrink-0 w-8 h-8 rounded-lg bg-brand-red text-white text-sm font-black flex items-center justify-center">
        {no}
      </span>
      <span className="pt-1">{title}</span>
    </h2>
    <div className="text-gray-600 leading-relaxed space-y-3 pl-11">{children}</div>
  </div>
);

const Bullets = ({ items }: { items: string[] }) => (
  <ul className="list-disc pl-5 space-y-1.5">
    {items.map((it, i) => (
      <li key={i}>{it}</li>
    ))}
  </ul>
);

const KebijakanPrivasi = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-white">
      {/* Hero */}
      <section className="bg-brand-dark text-white pt-12 pb-10">
        <div className="container mx-auto px-4 md:px-8">
          <span className="text-brand-gold font-bold tracking-widest uppercase text-sm">Legal</span>
          <h1 className="text-3xl md:text-4xl font-black uppercase tracking-tight mt-1">Kebijakan Privasi</h1>
          <p className="text-white/60 text-sm mt-2">Terakhir diperbarui: {TERBARU}</p>
        </div>
      </section>

      <section className="py-12">
        <div className="container mx-auto px-4 md:px-8">
          <div className="max-w-3xl mx-auto">
            <p className="text-gray-600 leading-relaxed mb-10 bg-zinc-50 border-l-4 border-brand-red p-4 rounded-r-lg">
              DPC PDI Perjuangan Kabupaten Banjarnegara ("kami") menghargai privasi setiap pengunjung dan
              pengguna layanan website <strong>pdip-banjarnegara.id</strong>. Kebijakan ini menjelaskan data
              apa yang kami kumpulkan, bagaimana kami menggunakannya, dan hak yang Anda miliki atas data tersebut.
            </p>

            <Section no={1} title="Informasi yang Kami Kumpulkan">
              <p>Data yang terkumpul bergantung pada layanan yang Anda gunakan di website ini:</p>
              <Bullets
                items={[
                  'Data pendaftaran layanan KIP/PIP: nama lengkap, nomor induk/nik, alamat, nomor telepon, dan keterangan kebutuhan bantuan.',
                  'Data pendaftaran anggota/kader: nama lengkap, tanggal lahir, alamat domisili, profesi/pekerjaan, dan kontak.',
                  'Data aspirasi: nama pengirim (bisa dianonimkan), kategori aspirasi, dan isi aspirasi yang Anda kirimkan.',
                  'Data teknis otomatis: halaman yang dikunjungi, sumber tautan (referrer), dan waktu kunjungan — dikumpulkan untuk statistik pengembangan website.',
                ]}
              />
            </Section>

            <Section no={2} title="Cara Kami Menggunakan Informasi">
              <Bullets
                items={[
                  'Memproses dan menindaklanjuti permohonan bantuan KIP/PIP serta pendaftaran anggota/kader.',
                  'Menghubungi Anda untuk verifikasi dan pemberitahuan hasil proses.',
                  'Menampilkan aspirasi yang telah dimoderasi di halaman publik sesuai kategorinya.',
                  'Menyusun statistik kunjungan secara agregat untuk meningkatkan kualitas konten dan layanan website.',
                ]}
              />
              <p>
                Kami <strong>tidak</strong> menggunakan data Anda untuk kampanye komersial, dan kami{' '}
                <strong>tidak</strong> menjual atau menyewakan data pribadi Anda kepada pihak mana pun.
              </p>
            </Section>

            <Section no={3} title="Cookie & Pelacakan">
              <p>
                Website ini menggunakan pelacakan kunjungan sederhana yang disimpan di server kami sendiri
                (tanpa iklan pihak ketiga). Data yang direkam hanya berupa halaman yang dikunjungi dan waktu
                kunjungannya, sehingga tidak mengidentifikasi pribadi Anda. Token sesi admin disimpan di
                penyimpanan lokal peramban dan hanya berlaku untuk panel pengelolaan.
              </p>
            </Section>

            <Section no={4} title="Penyimpanan & Keamanan Data">
              <Bullets
                items={[
                  'Data disimpan di server yang berlokasi di Indonesia dan hanya diakses melalui panel admin oleh pengurus/sekretariat yang diberi wewenang.',
                  'Akses panel admin dilindungi kata sandi dan token sesi.',
                  'Kami menerapkan pembatasan ukuran & tipe berkas pada semua unggahan untuk menjaga keamanan server.',
                ]}
              />
            </Section>

            <Section no={5} title="Berbagi Informasi">
              <p>
                Informasi pendaftar layanan bantuan hanya dibagikan kepada pengurus DPC yang bertugas
                memverifikasi. Bila diwajibkan oleh ketentuan hukum yang berlaku atau permintaan resmi
                berwenang, kami dapat mengungkapkan data sebatas yang diperlukan.
              </p>
            </Section>

            <Section no={6} title="Hak Anda">
              <Bullets
                items={[
                  'Meminta salinan, koreksi, atau penghapusan data pribadi Anda yang tersimpan.',
                  'Menarik permohonan aspirasi atau pendaftaran yang pernah Anda kirim.',
                  'Menanyakan cara data Anda digunakan kapan saja melalui kontak resmi di bawah.',
                ]}
              />
              <p>
                Permintaan dapat disampaikan melalui email{' '}
                <strong>sekretariat@pdip-banjarnegara.id</strong> atau langsung ke kantor DPC. Kami akan
                menindaklanjuti dalam waktu wajar.
              </p>
            </Section>

            <Section no={7} title="Perubahan Kebijakan">
              <p>
                Kebijakan ini dapat diperbarui dari waktu ke waktu. Setiap perubahan akan dipublikasikan di
                halaman ini beserta tanggal pembaruannya.
              </p>
            </Section>

            <div className="mt-12 bg-brand-dark text-white rounded-xl p-6">
              <h3 className="font-bold uppercase tracking-wider mb-2">Kontak Privasi</h3>
              <p className="text-white/70 text-sm">
                DPC PDI Perjuangan Kabupaten Banjarnegara — Jl. Letnan Karjono No 21, Parakancanggah
                Banjarnegara. Email: sekretariat@pdip-banjarnegara.id
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default KebijakanPrivasi;
