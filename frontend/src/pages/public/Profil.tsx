import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation, useSearchParams, Link } from 'react-router-dom';
import { CheckCircle2, Award, Users, Target, Clock, Shield, Compass, Scale } from 'lucide-react';
import { useContent, section, DEFAULT_CONTENT } from '../../content/useContent';

interface Structure {
  id: number;
  name: string;
  position: string;
  imageUrl: string | null;
  order: number;
  quote?: string | null;
  termLabel?: string | null;
  isCore?: boolean;
}

const ADART_ICONS = [Compass, Scale, Shield];

interface FraksiMember {
  id: number;
  name: string;
  position: string;
  imageUrl: string | null;
  order: number;
  quote?: string | null;
  termLabel?: string | null;
  isFeatured?: boolean;
}

// Data fraksi dimuat dari backend (/api/fraksi) dan dikelola lewat dasbor admin.

interface VisiMisiSection {
  pasal: string;
  title: string;
  items: string[];
}

const VISI_INTRO =
  'Visi Partai adalah keadaan pada masa depan yang diidamkan oleh Partai, dan oleh karena itu menjadi arah bagi perjuangan Partai. Berdasarkan amanat Pasal 6 Anggaran Dasar Partai PDI Perjuangan, Partai adalah:';

const VISI_ITEMS: string[] = [
  'Alat perjuangan guna membentuk dan membangun karakter bangsa berdasarkan Pancasila 1 Juni 1945;',
  'Alat perjuangan untuk melahirkan kehidupan berbangsa dan bernegara yang ber-Ketuhanan, memiliki semangat sosio nasionalisme, dan sosio demokrasi (Tri Sila);',
  'Alat perjuangan untuk menentang segala bentuk individualisme dan untuk menghidupkan jiwa dan semangat gotong royong dalam kehidupan bermasyarakat, berbangsa dan bernegara (Eka Sila);',
  'Wadah komunikasi politik, mengembangkan dan memperkuat partisipasi politik warga negara; dan',
  'Wadah untuk membentuk kader bangsa yang berjiwa pelopor, dan memiliki pemahaman, kemampuan menjabarkan dan melaksanakan ajaran Bung Karno dalam kehidupan bermasyarakat, berbangsa, dan bernegara.',
];

const MISI_INTRO =
  'Misi Partai adalah muatan hidup yang diemban oleh partai, sekaligus menjadi dasar pemikiran atas keberlangsungan eksistensi Partai, sebagaimana diamanatkan dalam Pasal 7, 8, 9 dan 10 Anggaran Dasar Partai, yaitu:';

const MISI_SECTIONS: VisiMisiSection[] = [
  {
    pasal: 'Pasal 7',
    title: 'Partai mempunyai tujuan umum',
    items: [
      'Mewujudkan cita-cita Proklamasi Kemerdekaan 17 Agustus 1945 sebagaimana dimaksud dalam Pembukaan Undang-Undang Dasar Negara Republik Indonesia Tahun 1945 dalam bentuk mewujudkan masyarakat adil dan makmur dalam bingkai Negara Kesatuan Republik Indonesia yang bersemboyan Bhinneka Tunggal Ika; dan',
      'Berjuang mewujudkan Indonesia sejahtera berkeadilan sosial yang berdaulat di bidang politik, berdiri di atas kaki sendiri di bidang ekonomi, dan Indonesia yang berkepribadian dalam kebudayaan.',
    ],
  },
  {
    pasal: 'Pasal 8',
    title: 'Partai mempunyai tujuan khusus',
    items: [
      'Membangun gerakan politik yang bersumber pada kekuatan rakyat untuk mewujudkan kesejahteraan berkeadilan sosial;',
      'Membangun semangat, mengkonsolidasi kemauan, mengorganisir tindakan dan kekuatan rakyat, mendidik dan menuntun rakyat untuk membangun kesadaran politik dan mengolah semua tenaga rakyat dalam satu gerakan politik untuk mencapai kemerdekaan politik dan ekonomi;',
      'Memperjuangkan hak rakyat atas politik, ekonomi, sosial dan budaya, terutama demi pemenuhan kebutuhan absolut rakyat, yaitu kebutuhan material berupa sandang, pangan, papan dan kebutuhan spiritual berupa kebudayaan, pendidikan dan kesehatan;',
      'Berjuang mendapatkan kekuasaan politik secara konstitusional sebagai alat untuk mewujudkan amanat Undang-Undang Dasar Negara Republik Indonesia Tahun 1945, yaitu mewujudkan pemerintahan yang melindungi segenap bangsa Indonesia dan seluruh tumpah darah Indonesia, memajukan kesejahteraan umum, mencerdaskan kehidupan bangsa, serta ikut melaksanakan ketertiban dunia yang berdasarkan kemerdekaan, perdamaian abadi dan keadilan sosial; dan',
      'Menggalang solidaritas dan membangun kerjasama internasional berdasarkan spirit Dasa Sila Bandung dalam upaya mewujudkan cita-cita Pembukaan Undang-Undang Dasar Negara Republik Indonesia Tahun 1945.',
    ],
  },
  {
    pasal: 'Pasal 9',
    title: 'Partai mempunyai fungsi',
    items: [
      'Mendidik dan mencerdaskan rakyat agar bertanggung jawab menggunakan hak dan kewajibannya sebagai warga negara;',
      'Melakukan rekrutmen anggota dan kader Partai untuk ditugaskan dalam struktural Partai, Lembaga-Lembaga Politik dan Lembaga-Lembaga Publik;',
      'Membentuk kader Partai yang berjiwa pelopor, dan memiliki pemahaman, kemampuan menjabarkan dan melaksanakan ajaran Bung Karno dalam kehidupan bermasyarakat, berbangsa, dan bernegara;',
      'Menghimpun, merumuskan, dan memperjuangkan aspirasi rakyat menjadi kebijakan pemerintahan negara;',
      'Menghimpun, membangun dan menggerakkan kekuatan rakyat guna membangun dan mencapai cita-cita masyarakat Pancasila; dan',
      'Membangun komunikasi politik berlandaskan hakekat dasar kehidupan berpolitik, serta membangun partisipasi politik warga negara.',
    ],
  },
  {
    pasal: 'Pasal 10',
    title: 'Partai mempunyai tugas',
    items: [
      'Mempertahankan dan mewujudkan cita-cita negara Proklamasi 17 Agustus 1945 di dalam Negara Kesatuan Republik Indonesia;',
      'Mempertahankan, menyebarluaskan dan melaksanakan Pancasila sebagai dasar, pandangan hidup, tujuan berbangsa dan bernegara;',
      'Menjabarkan, menyebarluaskan dan membumikan ajaran Bung Karno dalam kehidupan bermasyarakat, berbangsa, dan bernegara;',
      'Menghimpun dan memperjuangkan aspirasi rakyat berdasarkan ideologi Pancasila 1 Juni 1945 dan Undang-Undang Dasar Negara Republik Indonesia Tahun 1945, serta jalan TRISAKTI sebagai pedoman strategi dan tujuan kebijakan politik Partai;',
      'Memperjuangkan kebijakan politik Partai menjadi kebijakan politik penyelenggaraan Negara;',
      'Mempersiapkan kader Partai sebagai petugas Partai dalam jabatan politik dan jabatan publik;',
      'Mempengaruhi dan mengawasi jalannya penyelenggaraan negara agar senantiasa berdasarkan pada ideologi Pancasila 1 Juni 1945 dan Undang-Undang Dasar Negara Republik Indonesia Tahun 1945, serta jalan TRISAKTI sebagai pedoman strategi dan tujuan kebijakan politik Partai demi terwujudnya pemerintahan yang kuat, efektif, bersih dan berwibawa;',
      'Sebagai poros kekuatan politik nasional wajib berperan aktif dalam menghidupkan spirit Dasa Sila Bandung untuk membangun konsolidasi dan solidaritas antar bangsa sebagai bentuk perlawanan terhadap liberalisme dan individualisme.',
    ],
  },
];

const Profil = () => {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<'tentang' | 'adart'>('tentang');
  const [structures, setStructures] = useState<Structure[]>([]);
  const [fraksi, setFraksi] = useState<FraksiMember[]>([]);

  // Konten halaman profil dari CMS (dasbor admin: Konten Profil)
  const content = useContent();
  const pf = section(content, 'cms_profil');
  const dpf = DEFAULT_CONTENT.cms_profil as unknown as Record<string, string>;
  const f = (k: string) => (pf as unknown as Record<string, string | undefined>)?.[k] || dpf[k];

  useEffect(() => {
    if (location.pathname === '/profil-ad-art' || searchParams.get('tab') === 'adart') {
      setActiveTab('adart');
    } else {
      setActiveTab('tentang');
    }
  }, [location.pathname, searchParams]);

  useEffect(() => {
    fetch((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/structures')
      .then(res => res.json())
      .then((data) => setStructures(Array.isArray(data) ? data : []))
      .catch(() => setStructures([]));
  }, []);

  useEffect(() => {
    fetch((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/fraksi')
      .then(res => res.json())
      .then((data) => setFraksi(Array.isArray(data) ? data : []))
      .catch(() => setFraksi([]));
  }, []);

  return (
    <div className="bg-white">
      {/* Header Banner */}
      <section className="relative h-[50vh] flex items-center justify-center bg-brand-dark text-white pt-16">
        <div className="absolute inset-0 bg-gradient-to-t from-brand-dark to-transparent z-10"></div>
        <img 
          src="/3.jpg" 
          alt="Profil PDI Perjuangan" 
          className="absolute inset-0 w-full h-full object-cover z-0 opacity-40"
        />
        <div className="relative z-20 text-center px-4 max-w-4xl mt-8">
          <motion.span 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-brand-gold font-bold tracking-widest uppercase mb-4 block text-sm"
          >
            Profil Resmi Partai
          </motion.span>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-4xl md:text-6xl font-black mb-6 uppercase"
          >
            {activeTab === 'tentang' ? (pf?.bannerTitleTentang || 'Mengenal Lebih Dekat') : (pf?.bannerTitleAdart || 'AD / ART PARTAI')}
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-base md:text-lg text-gray-300 font-light"
          >
            {activeTab === 'tentang' 
              ? (pf?.bannerSubtitleTentang || 'Sejarah, Visi, Misi, dan Perjuangan DPC PDI Perjuangan Banjarnegara.') 
              : (pf?.bannerSubtitleAdart || 'Anggaran Dasar & Anggaran Rumah Tangga PDI Perjuangan sebagai konstitusi tertinggi organisasi.')}
          </motion.p>
        </div>
      </section>

      {/* Tab Switcher */}
      <div className="bg-zinc-50 border-b border-gray-200 sticky top-16 z-30 shadow-sm">
        <div className="container mx-auto px-4 md:px-8 flex justify-center">
          <div className="flex space-x-8">
            <button 
              onClick={() => setActiveTab('tentang')}
              className={`py-4 px-6 font-bold text-sm uppercase tracking-wider border-b-2 transition-all flex items-center space-x-2 ${
                activeTab === 'tentang' 
                  ? 'border-brand-red text-brand-red scale-105' 
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <Users size={16} />
              <span>Tentang Kami & Sejarah</span>
            </button>
            <button 
              onClick={() => setActiveTab('adart')}
              className={`py-4 px-6 font-bold text-sm uppercase tracking-wider border-b-2 transition-all flex items-center space-x-2 ${
                activeTab === 'adart' 
                  ? 'border-brand-red text-brand-red scale-105' 
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <Scale size={16} />
              <span>Konstitusi AD / ART</span>
            </button>
            <Link 
              to="/profil-lambang"
              className="py-4 px-6 font-bold text-sm uppercase tracking-wider border-b-2 border-transparent text-gray-500 hover:text-brand-red transition-all flex items-center space-x-2"
            >
              <Shield size={16} />
              <span>Lambang & Bendera</span>
            </Link>
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'tentang' ? (
          <motion.div
            key="tentang"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.3 }}
          >
            {/* Sejarah Section */}
            <section className="py-20">
              <div className="container mx-auto px-4 md:px-8">
                <div className="flex flex-col md:flex-row gap-16">
                  <div className="md:w-1/2">
                    <h2 className="text-4xl font-black text-brand-dark mb-6 uppercase leading-tight">{pf?.sejarahTitle1 || 'Sejarah Perjuangan'} <br/><span className="text-brand-red">{pf?.sejarahTitle2 || 'Partai'}</span></h2>
                    <p className="text-gray-600 mb-6 text-lg leading-relaxed">
                      {f('sejarahP1')}
                    </p>
                    <p className="text-gray-600 mb-8 text-lg leading-relaxed">
                      {f('sejarahP2')}
                    </p>
                    
                    <div className="grid grid-cols-2 gap-6 mt-10 border-t border-gray-100 pt-10">
                      <div className="flex items-start space-x-4">
                        <div className="bg-red-50 text-brand-red p-3 rounded-lg"><Clock size={24} /></div>
                        <div>
                          <h4 className="font-bold text-xl text-brand-dark">{pf?.stat1Value || '1999'}</h4>
                          <p className="text-sm text-gray-500">{pf?.stat1Label || 'Tahun Deklarasi PDI Perjuangan'}</p>
                        </div>
                      </div>
                      <div className="flex items-start space-x-4">
                        <div className="bg-red-50 text-brand-red p-3 rounded-lg"><Users size={24} /></div>
                        <div>
                          <h4 className="font-bold text-xl text-brand-dark">{pf?.stat2Value || 'Jutaan'}</h4>
                          <p className="text-sm text-gray-500">{pf?.stat2Label || 'Kader & Simpatisan Aktif'}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="md:w-1/2 relative">
                    <div className="absolute inset-0 bg-brand-red translate-x-4 translate-y-4 rounded-sm z-0"></div>
                    <img src={pf?.sejarahImage || '/media/apel-siaga-dpc-pdip-banjarnegara-jawa-tengah-sabtu-2762020_169.jpeg'} alt="Sejarah" className="relative z-10 w-full h-full object-cover rounded-sm shadow-xl" />
                  </div>
                </div>
              </div>
            </section>

            {/* Visi Misi Section */}
            <section className="py-20 bg-gray-50 border-t border-gray-200">
              <div className="container mx-auto px-4 md:px-8">
                <div className="text-center mb-16 max-w-3xl mx-auto">
                  <span className="text-brand-red font-bold tracking-widest uppercase mb-2 block">Landasan Gerak</span>
                  <h2 className="text-4xl font-black text-brand-dark uppercase">Visi & Misi</h2>
                  <p className="text-gray-500 mt-4">
                    Merujuk pada Anggaran Dasar & Anggaran Rumah Tangga PDI Perjuangan.
                  </p>
                  <div className="w-24 h-1 bg-brand-red mx-auto mt-6"></div>
                </div>

                {/* Visi */}
                <div className="max-w-5xl mx-auto bg-white rounded-sm shadow-xl border-t-4 border-brand-red overflow-hidden">
                  <div className="bg-gradient-to-r from-brand-red to-red-700 px-8 md:px-12 py-8">
                    <div className="flex items-center space-x-4">
                      <div className="bg-white/20 text-white p-4 rounded-full"><Target size={32} /></div>
                      <div>
                        <span className="text-red-100 text-xs font-bold uppercase tracking-widest">Visi PDI Perjuangan</span>
                        <h3 className="text-3xl font-black text-white uppercase">Visi</h3>
                      </div>
                    </div>
                  </div>
                  <div className="px-8 md:px-12 py-10">
                    <p className="text-lg text-gray-600 leading-relaxed font-light mb-6">{VISI_INTRO}</p>
                    <ol className="space-y-4">
                      {VISI_ITEMS.map((item, idx) => (
                        <li key={idx} className="flex items-start space-x-4">
                          <span className="shrink-0 w-8 h-8 rounded-full bg-brand-red text-white font-bold text-sm flex items-center justify-center mt-0.5">
                            {idx + 1}
                          </span>
                          <span className="text-gray-700 text-lg leading-relaxed">{item}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>

                {/* Misi */}
                <div className="max-w-5xl mx-auto bg-white rounded-sm shadow-xl border-t-4 border-gray-800 overflow-hidden mt-12">
                  <div className="bg-gradient-to-r from-gray-800 to-gray-900 px-8 md:px-12 py-8">
                    <div className="flex items-center space-x-4">
                      <div className="bg-white/10 text-white p-4 rounded-full"><Award size={32} /></div>
                      <div>
                        <span className="text-gray-300 text-xs font-bold uppercase tracking-widest">Misi PDI Perjuangan</span>
                        <h3 className="text-3xl font-black text-white uppercase">Misi</h3>
                      </div>
                    </div>
                  </div>
                  <div className="px-8 md:px-12 py-10">
                    <p className="text-lg text-gray-600 leading-relaxed font-light mb-8">{MISI_INTRO}</p>
                    <div className="space-y-8">
                      {MISI_SECTIONS.map((ms) => (
                        <div key={ms.pasal} className="border-l-4 border-brand-red pl-6">
                          <span className="inline-block bg-brand-red text-white text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-2">
                            {ms.pasal}
                          </span>
                          <h4 className="text-xl font-black text-brand-dark uppercase mb-4">{ms.title}</h4>
                          <ul className="space-y-3">
                            {ms.items.map((item, idx) => (
                              <li key={idx} className="flex items-start space-x-3">
                                <CheckCircle2 className="text-brand-red shrink-0 mt-1" size={18} />
                                <span className="text-gray-700 leading-relaxed">{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Struktur Kepemimpinan - Pengurus Inti DPC */}
            {structures.length > 0 && (() => {
              const sorted = [...structures].sort((a, b) => a.order - b.order);
              const core = sorted.filter(s => s.isCore);
              const featured = core[0];
              const otherCore = core.slice(1);
              const others = sorted.filter(s => !s.isCore);
              return (
                <section className="py-20 bg-brand-dark text-white relative overflow-hidden">
                  <div className="absolute inset-0 opacity-5 bg-[url('/logopdip.png')] bg-center bg-no-repeat bg-contain pointer-events-none"></div>
                  <div className="container mx-auto px-4 md:px-8 relative z-10">
                    <div className="text-center mb-16 max-w-3xl mx-auto">
                      <span className="text-brand-gold font-bold tracking-widest uppercase mb-2 block">Pengurus Inti DPC</span>
                      <h2 className="text-4xl font-black uppercase">Struktur Kepemimpinan</h2>
                      <div className="w-24 h-1 bg-brand-gold mx-auto mt-6"></div>
                      {featured?.termLabel && (
                        <p className="text-gray-400 mt-4">{featured.termLabel}</p>
                      )}
                    </div>

                    {/* Ketua DPC - Kartu Utama */}
                    {featured && (
                      <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.5 }}
                        className="max-w-5xl mx-auto bg-gradient-to-br from-zinc-800 to-zinc-900 border border-zinc-700 rounded-2xl overflow-hidden shadow-2xl mb-8"
                      >
                        <div className="flex flex-col md:flex-row">
                          <div className="md:w-2/5 bg-zinc-800">
                            {featured.imageUrl ? (
                              <img src={featured.imageUrl} alt={featured.name} className="w-full h-80 md:h-full object-cover object-top" />
                            ) : (
                              <div className="w-full h-80 md:h-full flex items-center justify-center text-7xl font-black text-brand-red/30">{featured.name.charAt(0)}</div>
                            )}
                          </div>
                          <div className="md:w-3/5 p-8 md:p-10 flex flex-col justify-center">
                            <span className="inline-block self-start bg-brand-gold text-brand-dark text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider mb-4">
                              {featured.position}
                            </span>
                            <h3 className="text-3xl md:text-4xl font-black mb-2">{featured.name}</h3>
                            <p className="text-brand-gold font-semibold mb-6">{featured.termLabel || 'DPC PDI Perjuangan Banjarnegara'}</p>
                            {featured.quote && (
                              <div className="relative pl-6 border-l-4 border-brand-red">
                                <span className="absolute -left-3 -top-4 text-6xl text-brand-red/30 font-serif select-none">&ldquo;</span>
                                <p className="text-gray-300 italic leading-relaxed">{featured.quote}</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {/* Sekretaris, Bendahara, Wakilnya */}
                    {otherCore.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto mb-8">
                        {otherCore.map((s, idx) => (
                          <motion.div
                            key={s.id}
                            initial={{ opacity: 0, y: 30 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.5, delay: idx * 0.1 }}
                            className="bg-zinc-800/80 border border-zinc-700 rounded-2xl overflow-hidden shadow-xl"
                          >
                            {s.imageUrl ? (
                              <img src={s.imageUrl} alt={s.name} className="w-full h-72 object-cover object-top" />
                            ) : (
                              <div className="w-full h-72 flex items-center justify-center text-6xl font-black text-brand-gold/30">{s.name.charAt(0)}</div>
                            )}
                            <div className="p-6 text-center">
                              <span className="inline-block bg-brand-red text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider mb-3">
                                {s.position}
                              </span>
                              <h4 className="text-xl font-bold">{s.name}</h4>
                              {s.termLabel && <p className="text-gray-400 text-sm mt-1">{s.termLabel}</p>}
                              {s.quote && <p className="text-gray-300 text-sm italic mt-3 leading-relaxed">{s.quote}</p>}
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}

                    {/* Pengurus DPC Lainnya */}
                    {others.length > 0 && (
                      <div>
                        <div className="text-center mb-8">
                          <h3 className="text-2xl font-black uppercase text-gray-300">Pengurus DPC</h3>
                          <div className="w-16 h-0.5 bg-brand-red mx-auto mt-3"></div>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                          {others.map((s, idx) => (
                            <motion.div
                              key={s.id}
                              initial={{ opacity: 0, y: 20 }}
                              whileInView={{ opacity: 1, y: 0 }}
                              viewport={{ once: true }}
                              transition={{ duration: 0.4, delay: idx * 0.05 }}
                              className="bg-zinc-800/60 border border-zinc-700/60 rounded-xl p-5 text-center hover:border-brand-gold/50 transition-colors"
                            >
                              <div className="w-20 h-20 mx-auto rounded-full overflow-hidden bg-zinc-700 mb-3">
                                {s.imageUrl ? (
                                  <img src={s.imageUrl} alt={s.name} className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-2xl font-bold text-brand-gold/70">{s.name.charAt(0)}</div>
                                )}
                              </div>
                              <h5 className="font-bold text-sm">{s.name}</h5>
                              <p className="text-brand-gold text-xs mt-1">{s.position}</p>
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              );
            })()}

            {/* Fraksi PDI Perjuangan DPRD */}
            {fraksi.length > 0 && (() => {
              const sorted = [...fraksi].sort((a, b) => a.order - b.order);
              const featured = sorted.find(m => m.isFeatured) || sorted[0];
              const rest = sorted.filter(m => m !== featured);
              return (
                <section className="py-20 bg-brand-dark text-white relative overflow-hidden border-t border-zinc-800">
                  <div className="absolute inset-0 opacity-5 bg-[url('/logopdip.png')] bg-center bg-no-repeat bg-contain pointer-events-none"></div>
                  <div className="container mx-auto px-4 md:px-8 relative z-10">
                    <div className="text-center mb-16 max-w-3xl mx-auto">
                      <span className="text-brand-gold font-bold tracking-widest uppercase mb-2 block">Di DPRD Kabupaten Banjarnegara</span>
                      <h2 className="text-4xl font-black uppercase">Fraksi PDI Perjuangan</h2>
                      <div className="w-24 h-1 bg-brand-gold mx-auto mt-6"></div>
                      {featured?.termLabel && (
                        <p className="text-gray-400 mt-4">{featured.termLabel}</p>
                      )}
                    </div>

                    {/* Ketua Fraksi - Kartu Utama */}
                    {featured && (
                      <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.5 }}
                        className="max-w-5xl mx-auto bg-gradient-to-br from-zinc-800 to-zinc-900 border border-zinc-700 rounded-2xl overflow-hidden shadow-2xl mb-8"
                      >
                        <div className="flex flex-col md:flex-row">
                          <div className="md:w-2/5 bg-zinc-800">
                            {featured.imageUrl ? (
                              <img src={featured.imageUrl} alt={featured.name} className="w-full h-80 md:h-full object-cover object-top" />
                            ) : (
                              <div className="w-full h-80 md:h-full flex items-center justify-center text-7xl font-black text-brand-red/30">{featured.name.charAt(0)}</div>
                            )}
                          </div>
                          <div className="md:w-3/5 p-8 md:p-10 flex flex-col justify-center">
                            <span className="inline-block self-start bg-brand-gold text-brand-dark text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider mb-4">
                              {featured.position}
                            </span>
                            <h3 className="text-3xl md:text-4xl font-black mb-2">{featured.name}</h3>
                            <p className="text-brand-gold font-semibold mb-6">{featured.termLabel || 'Fraksi PDI Perjuangan DPRD Kabupaten Banjarnegara'}</p>
                            {featured.quote && (
                              <div className="relative pl-6 border-l-4 border-brand-red">
                                <span className="absolute -left-3 -top-4 text-6xl text-brand-red/30 font-serif select-none">&ldquo;</span>
                                <p className="text-gray-300 italic leading-relaxed">{featured.quote}</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {/* Anggota Fraksi */}
                    {rest.length > 0 && (
                      <div>
                        <div className="text-center mb-8">
                          <h3 className="text-2xl font-black uppercase text-gray-300">Anggota Fraksi</h3>
                          <div className="w-16 h-0.5 bg-brand-red mx-auto mt-3"></div>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                          {rest.map((m, idx) => (
                            <motion.div
                              key={m.id}
                              initial={{ opacity: 0, y: 20 }}
                              whileInView={{ opacity: 1, y: 0 }}
                              viewport={{ once: true }}
                              transition={{ duration: 0.4, delay: idx * 0.05 }}
                              className="bg-zinc-800/60 border border-zinc-700/60 rounded-xl p-5 text-center hover:border-brand-gold/50 transition-colors"
                            >
                              <div className="w-20 h-20 mx-auto rounded-full overflow-hidden bg-zinc-700 mb-3">
                                {m.imageUrl ? (
                                  <img src={m.imageUrl} alt={m.name} className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-2xl font-bold text-brand-gold/70">{m.name.charAt(0)}</div>
                                )}
                              </div>
                              <h5 className="font-bold text-sm">{m.name}</h5>
                              <p className="text-brand-gold text-xs mt-1">{m.position}</p>
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              );
            })()}
          </motion.div>
        ) : (
          <motion.div
            key="adart"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.3 }}
          >
            {/* Fondasi Organisasi Section */}
            <section className="py-20 bg-white">
              <div className="container mx-auto px-4 md:px-8">
                <div className="row justify-center mb-16 text-center">
                  <div className="max-w-4xl mx-auto">
                    <h3 className="text-3xl md:text-5xl font-black mb-6 text-brand-dark uppercase">Fondasi Konstitusi Organisasi</h3>
                    <div className="relative p-8 md:p-12 rounded-2xl bg-zinc-50 border border-zinc-200 mt-8 shadow-inner">
                      <span className="absolute top-2 left-6 text-brand-red/10 text-8xl font-serif select-none">“</span>
                      <p className="text-xl md:text-2xl font-medium fst-italic text-gray-700 mb-0 leading-relaxed italic relative z-10">
                        {f('adartQuote')}
                      </p>
                    </div>
                  </div>
                </div>

              </div>
            </section>

            {/* Fungsi Utama AD/ART */}
            <section className="py-20 bg-zinc-50 border-t border-gray-200">
              <div className="container mx-auto px-4 md:px-8">
                <div className="text-center mb-16 max-w-3xl mx-auto">
                  <span className="text-brand-red font-bold tracking-widest uppercase mb-2 block">{pf?.adartLabel || 'Aturan Disiplin'}</span>
                  <h2 className="text-3xl md:text-5xl font-black text-brand-dark uppercase">{pf?.adartSectionTitle || 'Fungsi Utama AD / ART'}</h2>
                  <div className="w-24 h-1 bg-brand-red mx-auto mt-6"></div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  {(pf?.fungsiList?.length ? pf.fungsiList : [
                    { title: 'Landasan Gerak', text: 'Sebagai pedoman arah perjuangan partai agar tetap tegak lurus pada ideologi Pancasila dan ajaran Bung Karno dalam menyejahterakan rakyat.' },
                    { title: 'Aturan Main Organisasi', text: 'Mengatur mekanisme pengambilan keputusan di berbagai level struktural, hak & kewajiban anggota, serta sanksi disiplin partai.' },
                    { title: 'Penyelesaian Perselisihan', text: 'Menjadi rujukan konstitusional tertinggi untuk menuntaskan berbagai dinamika internal partai secara terhormat dan adil.' },
                  ]).map((f: { title: string; text: string }, idx: number) => {
                    const Icon = ADART_ICONS[idx % ADART_ICONS.length];
                    return (
                    <div key={idx} className="bg-white p-8 rounded-2xl border border-gray-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 relative overflow-hidden">
                      <div className="absolute top-0 left-0 w-1 bg-brand-gold h-full"></div>
                      <div className="w-12 h-12 bg-yellow-50 text-brand-gold-dark rounded-xl flex items-center justify-center mb-6">
                        <Icon size={24} />
                      </div>
                      <h5 className="text-xl font-bold text-brand-dark mb-3">{f.title}</h5>
                      <p className="text-gray-500 text-sm leading-relaxed">
                        {f.text}
                      </p>
                    </div>
                    );
                  })}
                </div>

                {pf?.adartDocUrl && (
                  <div className="text-center mt-12">
                    <a
                      href={pf.adartDocUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-brand-red text-white hover:bg-red-700 font-bold py-3.5 px-8 rounded-full shadow-lg transition-all text-sm uppercase tracking-wider inline-flex items-center gap-2"
                    >
                      {pf.adartDocLabel || 'Unduh Dokumen AD/ART (PDF)'}
                    </a>
                  </div>
                )}
              </div>
            </section>

            {/* CTA Konstitusi */}
            <section className="py-20 text-center bg-gradient-pdi text-white relative overflow-hidden">
              <div className="absolute inset-0 bg-black/10 z-0"></div>
              <div className="container mx-auto px-4 md:px-8 relative z-10">
                <h3 className="text-3xl md:text-5xl font-black mb-4 uppercase">Jadilah Kader yang Taat Konstitusi</h3>
                <p className="mb-8 opacity-80 text-lg max-w-2xl mx-auto">Pahami aturan partai, perkuat barisan, dan menangkan hati rakyat dengan gotong royong.</p>
                <Link 
                  to="/gabung" 
                  className="bg-white text-brand-red hover:bg-zinc-100 font-bold py-3.5 px-8 rounded-full shadow-lg transition-all text-sm uppercase tracking-wider inline-flex items-center gap-2"
                >
                  Daftar Anggota SIJUANG
                </Link>
              </div>
            </section>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Profil;
