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

const SyaratKetentuan = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-white">
      {/* Hero */}
      <section className="bg-brand-dark text-white pt-12 pb-10">
        <div className="container mx-auto px-4 md:px-8">
          <span className="text-brand-gold font-bold tracking-widest uppercase text-sm">Legal</span>
          <h1 className="text-3xl md:text-4xl font-black uppercase tracking-tight mt-1">Syarat & Ketentuan</h1>
          <p className="text-white/60 text-sm mt-2">Terakhir diperbarui: {TERBARU}</p>
        </div>
      </section>

      <section className="py-12">
        <div className="container mx-auto px-4 md:px-8">
          <div className="max-w-3xl mx-auto">
            <p className="text-gray-600 leading-relaxed mb-10 bg-zinc-50 border-l-4 border-brand-red p-4 rounded-r-lg">
              Selamat datang di website resmi DPC PDI Perjuangan Kabupaten Banjarnegara
              (<strong>pdip-banjarnegara.id</strong>). Dengan mengakses atau menggunakan website ini,
              Anda dianggap menyetujui syarat dan ketentuan berikut.
            </p>

            <Section no={1} title="Tentang Layanan">
              <p>
                Website ini adalah portal informasi resmi DPC PDI Perjuangan Kabupaten Banjarnegara yang
                menyajikan profil partai, berita/kegiatan, multimedia, galeri foto, agenda, serta layanan
                masyarakat berupa pengajuan aspirasi, pendaftaran anggota/kader, dan permohonan bantuan
                KIP/PIP.
              </p>
            </Section>

            <Section no={2} title="Penggunaan yang Diperbolehkan">
              <p>Dengan menggunakan layanan di website ini, Anda setuju untuk tidak:</p>
              <Bullets
                items={[
                  'Mengirim aspirasi yang mengandung ujaran kebencian, SARA, fitnah, atau konten melanggar hukum.',
                  'Memalsukan identitas, menyalahgunakan nama orang lain/pengurus partai, atau menyamar.',
                  'Mengirimkan permohonan layanan dengan data tidak benar atau berulang-ulang (spam).',
                  'Mencoba mengakses panel admin, menembus keamanan, atau mengganggu ketersediaan layanan.',
                  'Mengambil konten (artikel, foto, logo) untuk dipublikasikan ulang tanpa izin atau tanpa mencantumkan atribusi yang wajar.',
                ]}
              />
              <p>
                Konten yang dikirim melalui formulir aspirasi melewati proses moderasi sebelum tampil di
                halaman publik; pengiriman yang melanggar ketentuan ini dapat ditolak atau dihapus.
              </p>
            </Section>

            <Section no={3} title="Konten yang Anda Kirim">
              <p>
                Dengan mengirimkan aspirasi, foto, atau data melalui website ini, Anda menyatakan bahwa
                Anda berhak atas konten tersebut dan memberikan izin kepada DPC PDI Perjuangan Kabupaten
                Banjarnegara untuk menampilkannya di website dan media resmi partai sebatas untuk kepentingan
                informasi dan pelayanan masyarakat.
              </p>
            </Section>

            <Section no={4} title="Hak Kekayaan Intelektual">
              <p>
                Seluruh konten pada website ini — termasuk logo partai, foto kegiatan, artikel, dan
                desain — adalah milik DPC PDI Perjuangan Kabupaten Banjarnegara dan/atau pemilik hak
                terkait di DPP PDI Perjuangan. Penggunaan untuk pemberitaan wajar (fair use) diperbolehkan
                dengan mencantumkan sumber; penggunaan komersial memerlukan izin tertulis.
              </p>
            </Section>

            <Section no={5} title="Tautan & Konten Pihak Ketiga">
              <p>
                Website ini menampilkan sematan (embed) dari platform pihak ketiga seperti video YouTube,
                unggahan Instagram, dan peta lokasi. Konten dan kebijakan privasi platform tersebut berada
                di luar kendali kami — mohon rujuk ketentuan masing-masing platform.
              </p>
            </Section>

            <Section no={6} title="Batasan Tanggung Jawab">
              <p>
                Website ini disediakan "sebagaimana adanya". Meskipun kami berupaya menyajikan informasi
                yang akurat dan mutakhir, kami tidak menjamin ketiadaan kesalahan, dan tidak bertanggung
                jawab atas kerugian yang timbul dari penggunaan informasi di website ini. Informasi layanan
                bantuan (KIP/PIP) di website ini bukan merupakan keputusan akhir — keputusan resmi tetap
                melalui proses verifikasi oleh pengurus.
              </p>
            </Section>

            <Section no={7} title="Perubahan Ketentuan">
              <p>
                Kami dapat memperbarui syarat dan ketentuan ini sewaktu-waktu. Versi terbaru selalu tersedia
                di halaman ini beserta tanggal pembaruannya.
              </p>
            </Section>

            <Section no={8} title="Hukum yang Berlaku">
              <p>
                Syarat dan ketentuan ini tunduk pada hukum Negara Republik Indonesia. Sengketa yang timbul
                akan diselesaikan secara musyawarah atau melalui lembaga penyelesaian sengketa yang sah di
                Indonesia.
              </p>
            </Section>

            <div className="mt-12 bg-brand-dark text-white rounded-xl p-6">
              <h3 className="font-bold uppercase tracking-wider mb-2">Pertanyaan Seputar Ketentuan</h3>
              <p className="text-white/70 text-sm">
                Sekretariat DPC PDI Perjuangan Kabupaten Banjarnegara — Jl. Letnan Karjono No 21,
                Parakancanggah Banjarnegara. Email: sekretariat@pdip-banjarnegara.id
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default SyaratKetentuan;
