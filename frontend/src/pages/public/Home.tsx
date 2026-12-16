import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, ArrowRight, CheckCircle2, Plus, Tag, Eye } from 'lucide-react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useContent, section } from '../../content/useContent';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api';

interface Article {
  id: number;
  title: string;
  slug: string;
  content: string;
  imageUrl: string | null;
  category: string;
  tags: string | null;
  views: number;
  createdAt: string;
}

// Berita nasional DPP (hasil scrape di backend)
interface NasionalItem {
  slug: string;
  title: string;
  image: string;
  author: string;
  date: string;
}

const fmtNasionalDate = (d: string) => {
  const m = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec(d || '');
  if (!m) return d;
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]))
  );
};

// Fallback blog grid diambil dari CMS (cms_blog.fallbacks) — lihat Home component

// URL akun dari Pengaturan (cms_topbar/cms_footer) — fallback ke akun DPP PDI Perjuangan.
// Catatan: nilai cms_topbar.twitter lama dipakai untuk TikTok, jadi dideteksi lewat isi URL.
const SOCIAL_ICONS = [
  {
    name: 'Instagram',
    viewBox: '0 0 24 24',
    path: 'M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.051.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z',
    hover: 'hover:bg-[#E4405F]',
  },
  {
    name: 'Facebook',
    viewBox: '0 0 24 24',
    path: 'M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z',
    hover: 'hover:bg-[#1877F2]',
  },
  {
    name: 'TikTok',
    viewBox: '0 0 448 512',
    path: 'M448,209.91a210.06,210.06,0,0,1-122.77-39.25V349.38A162.55,162.55,0,1,1,185,188.31V278.2a74.62,74.62,0,1,0,52.23,71.18V0l88,0a121.18,121.18,0,0,0,1.86,22.17h0A122.18,122.18,0,0,0,381,102.39a121.43,121.43,0,0,0,67,20.14Z',
    hover: 'hover:bg-[#FE2C55]',
  },
  {
    name: 'YouTube',
    viewBox: '0 0 24 24',
    path: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
    hover: 'hover:bg-[#FF0000]',
  },
  {
    name: 'X (Twitter)',
    viewBox: '0 0 24 24',
    path: 'M18.901 1.154h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z',
    hover: 'hover:bg-white hover:text-brand-dark',
  },
];

const Home = () => {
  // Konten CMS (dengan default bawaan)
  const content = useContent();
  const heroC = section(content, 'cms_hero');
  const sambutanC = section(content, 'cms_sambutan');
  const tentangC = section(content, 'cms_tentang');
  const agendaC = section(content, 'cms_agenda');
  const programsC = section(content, 'cms_programs');
  const igC = section(content, 'cms_instagram');
  const faqC = section(content, 'cms_faq');
  const blogC = section(content, 'cms_blog');
  const topbarC = section(content, 'cms_topbar');
  const footerC = section(content, 'cms_footer');

  // URL ikon media sosial: utamakan akun DPC Banjarnegara dari Pengaturan,
  // fallback ke akun DPP. X hanya tampil bila ada URL X/Twitter yang dikonfigurasi.
  const pickUrl = (...vals: unknown[]): string => {
    const found = vals.find((v) => typeof v === 'string' && (v as string).trim() !== '');
    return typeof found === 'string' ? found.trim() : '';
  };
  const twValues = [footerC?.twitter, topbarC?.twitter];
  const xUrl = twValues.find((u) => typeof u === 'string' && /^https?:\/\/(www\.)?(x|twitter)\.com/i.test(u as string)) as string | undefined;
  const tiktokUrl = ([topbarC?.tiktok, footerC?.tiktok].find((u) => typeof u === 'string' && (u as string).trim() !== '') as string | undefined)
    ?? twValues.find((u) => typeof u === 'string' && /tiktok\.com/i.test(u as string)) as string | undefined;
  const socialUrl: Record<string, string> = {
    Instagram: pickUrl(footerC?.instagram, topbarC?.instagram, 'https://www.instagram.com/pdiperjuanganbanjarnegara/'),
    Facebook: pickUrl(footerC?.facebook, topbarC?.facebook, 'https://www.facebook.com/pdiperjuangan'),
    TikTok: tiktokUrl || 'https://www.tiktok.com/@pdiperjuangan',
    YouTube: pickUrl(footerC?.youtube, topbarC?.youtube, 'https://www.youtube.com/@pdiperjuangan'),
    'X (Twitter)': xUrl || '',
  };
  const PLACEHOLDER_IMG = blogC.placeholderImg;
  const fallbackBlogs = (blogC.fallbacks || []).map((b: any) => ({
    ...b,
    slug: '',
    date: new Date(2026, 8, 10),
    tags: [(b.category || 'pdip-perjuangan').toLowerCase()],
  }));

  // Countdown nyata: hitung mundur ke tanggal agenda dari CMS (format "10 Januari 2027, 09:00 WIB")
  const BULAN_ID = ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember'];

  const parseAgendaDate = (s: string): Date | null => {
    const m = /(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})(?:[,\s]+(\d{1,2}):(\d{2}))?/.exec(s || '');
    if (!m) return null;
    const month = BULAN_ID.indexOf(m[2].toLowerCase());
    if (month < 0) return null;
    const hh = m[4] ? Number(m[4]) : 0;
    const mm = m[5] ? Number(m[5]) : 0;
    // WIB = UTC+7 → konversi ke UTC
    return new Date(Date.UTC(Number(m[3]), month, Number(m[1]), hh - 7, mm));
  };

  const getDiff = (target: Date | null) => {
    if (!target) return { days: 0, hours: 0, minutes: 0, seconds: 0 };
    const diff = Math.max(0, target.getTime() - Date.now());
    return {
      days: Math.floor(diff / 86400000),
      hours: Math.floor(diff / 3600000) % 24,
      minutes: Math.floor(diff / 60000) % 60,
      seconds: Math.floor(diff / 1000) % 60,
    };
  };

  const agendaTarget = parseAgendaDate(agendaC.date);
  const [timeLeft, setTimeLeft] = useState(() => getDiff(agendaTarget));

  useEffect(() => {
    setTimeLeft(getDiff(parseAgendaDate(agendaC.date)));
    const timer = setInterval(() => setTimeLeft(getDiff(parseAgendaDate(agendaC.date))), 1000);
    return () => clearInterval(timer);
  }, [agendaC.date]);

  const scrollToAgenda = (e: React.MouseEvent) => {
    e.preventDefault(); // jangan andalkan perilaku hash bawaan (klik kedua tidak menggulir)
    const el = document.getElementById('agenda');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.history.replaceState(null, '', '#agenda');
    } else {
      window.location.hash = '';
    }
  };

  const [activeFaq, setActiveFaq] = useState<number | null>(0);

  // Fetch 3 berita terbaru untuk card frontpage
  const [latestArticles, setLatestArticles] = useState<Article[]>([]);

  useEffect(() => {
    axios.get(`${API_URL}/articles`)
      .then(res => setLatestArticles(res.data.slice(0, 5)))
      .catch(() => setLatestArticles([]));
  }, []);

  // Berita nasional dari DPP (pdiperjuangan.id) via /api/nasional
  const [nasional, setNasional] = useState<NasionalItem[]>([]);
  useEffect(() => {
    axios.get(`${API_URL}/nasional`)
      .then(res => setNasional(Array.isArray(res.data) ? res.data : []))
      .catch(() => setNasional([]));
  }, []);

  return (
    <div className="bg-white">
      {/* 1. Hero Section */}
      <section className="relative min-h-[90vh] flex items-center justify-start bg-brand-dark text-white pt-20 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/25 to-transparent z-10"></div>
        <motion.img 
          src={heroC.image || '/hero.jpg'} 
          alt="Hero Background" 
          initial={{ scale: 1.02 }}
          animate={{ scale: 1.12 }}
          transition={{ duration: 24, repeat: Infinity, repeatType: "reverse", ease: "linear" }}
          className="absolute inset-0 w-full h-full object-cover z-0"
        />

        {/* Floating Animated Orbs in the background */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
          <motion.div 
            animate={{ 
              x: [0, 50, -30, 0], 
              y: [0, -60, 40, 0] 
            }}
            transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-[20%] left-[10%] w-96 h-96 rounded-full bg-brand-red/15 blur-3xl"
          />
          <motion.div 
            animate={{ 
              x: [0, -60, 40, 0], 
              y: [0, 50, -50, 0] 
            }}
            transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }}
            className="absolute bottom-[20%] right-[30%] w-80 h-80 rounded-full bg-brand-gold/10 blur-3xl"
          />
        </div>

        {/* Maskot Barata — emblem bulat identitas partai di sisi kanan hero */}
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.5 }}
          className="hidden lg:block absolute right-[8%] bottom-[14%] z-10"
        >
          <motion.img
            src="/Barata_logo_PDIP.jpg"
            alt="Barata — Maskot PDI Perjuangan"
            animate={{ y: [0, -12, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
            className="w-44 xl:w-56 aspect-square object-cover rounded-full ring-4 ring-brand-gold/60 shadow-2xl shadow-black/40"
          />
          <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 bg-brand-gold text-brand-dark text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full shadow-lg whitespace-nowrap">
            Banteng Muda Berjuang
          </div>
        </motion.div>

        <div className="container mx-auto px-4 md:px-8 relative z-20 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Column: Text Content */}
            <div className="lg:col-span-7 max-w-3xl">
              <motion.h1 
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8 }}
                className="text-5xl md:text-7xl font-black mb-6 leading-tight text-white"
              >
                {heroC.title1} <br/>{heroC.title2}
              </motion.h1>
              <motion.p 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 1, delay: 0.3 }}
                className="text-lg md:text-2xl text-gray-200 mb-10 font-light max-w-2xl"
              >
                {heroC.subtitle}
              </motion.p>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.6 }}
              >
                {/^https?:/i.test(heroC.ctaLink || '') ? (
                  <a href={heroC.ctaLink} target="_blank" rel="noopener noreferrer" className="bg-brand-red hover:bg-red-800 text-white font-bold py-4 px-8 text-lg rounded-sm transition-colors inline-flex items-center">
                    {heroC.ctaText} <ArrowRight className="ml-2" size={20} />
                  </a>
                ) : (
                  <Link to={heroC.ctaLink || '/gabung'} className="bg-brand-red hover:bg-red-800 text-white font-bold py-4 px-8 text-lg rounded-sm transition-colors inline-flex items-center">
                    {heroC.ctaText} <ArrowRight className="ml-2" size={20} />
                  </Link>
                )}
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Ticker Berita Terbaru */}
      {latestArticles.length > 0 && (
        <div className="bg-white border-b border-gray-100 relative z-20">
          <div className="container mx-auto flex items-stretch">
            <span className="bg-brand-red text-white text-[11px] font-black uppercase tracking-wider px-4 flex items-center flex-shrink-0">
              Terbaru
            </span>
            <div className="overflow-hidden flex-1 relative group">
              <div className="flex whitespace-nowrap items-center py-2.5 animate-ticker group-hover:[animation-play-state:paused]">
                {[...latestArticles, ...latestArticles].map((a, i) => (
                  <a
                    key={`${a.id}-${i}`}
                    href={`/kabar/${a.slug}`}
                    className="inline-flex items-center text-sm text-gray-700 hover:text-brand-red mx-6 transition-colors"
                  >
                    <span className="w-1.5 h-1.5 bg-brand-red rounded-full mr-2 flex-shrink-0" />
                    {a.title}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Overlapping Feature Cards (Hidden as requested)
      <section className="relative z-30 -mt-20 px-4 md:px-8">
        <div className="container mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { title: "Siaga Darurat & Keamanan", icon: <Shield size={32} />, desc: "Memastikan perlindungan bagi setiap warga." },
              { title: "Peta Interaktif & Wilayah", icon: <Map size={32} />, desc: "Pemetaan daerah pemilihan terpadu." },
              { title: "Hak Sipil & Kebebasan", icon: <Users size={32} />, desc: "Menjamin hak konstitusional rakyat." },
              { title: "Transparansi Dokumen Publik", icon: <FileText size={32} />, desc: "Keterbukaan informasi pemerintahan." }
            ].map((feature, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="bg-white p-8 shadow-xl border-b-4 border-brand-red hover:-translate-y-2 transition-transform duration-300 group cursor-pointer"
              >
                <div className="text-brand-red mb-6 group-hover:scale-110 transition-transform origin-left">{feature.icon}</div>
                <h3 className="font-bold text-xl mb-3 text-brand-dark group-hover:text-brand-red transition-colors">{feature.title}</h3>
                <p className="text-gray-500 text-sm">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
      */}

      {/* 2. Sambutan Ketua DPC Section (Purbalingga feature match) */}
      <section className="py-20 bg-gradient-to-br from-white via-zinc-50 to-white relative overflow-hidden">
        <div className="container mx-auto px-4 md:px-8">
          <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-20">
            {/* Image Container with Elegant Red/Gold Border Effects */}
            <div className="w-full lg:w-2/5 flex justify-center relative">
              <div className="relative group">
                <div className="absolute -inset-4 bg-gradient-to-tr from-brand-red-darkest via-brand-red to-brand-gold rounded-2xl opacity-10 blur-xl group-hover:opacity-20 transition duration-500"></div>
                <div className="absolute -inset-1 bg-gradient-to-tr from-brand-red via-brand-gold to-brand-red rounded-2xl opacity-30 group-hover:opacity-50 transition duration-500"></div>
                
                <div className="relative bg-zinc-950 p-1.5 rounded-2xl shadow-2xl overflow-hidden max-w-[340px]">
                  <img 
                    src={sambutanC.img} 
                    alt={`${sambutanC.name} - ${sambutanC.title} PDIP Banjarnegara`} 
                    className="w-full h-auto object-cover rounded-xl grayscale group-hover:grayscale-0 transition duration-700" 
                  />
                  <div className="absolute bottom-4 left-4 right-4 bg-zinc-950/90 border border-white/10 backdrop-blur-md p-4 rounded-lg">
                    <h4 className="font-bold text-white text-lg">{sambutanC.name}</h4>
                    <p className="text-brand-gold text-xs font-bold uppercase tracking-widest mt-1">{sambutanC.title}</p>
                    <p className="text-zinc-400 text-[10px] mt-0.5">{sambutanC.masaBakti}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Greeting Message */}
            <div className="w-full lg:w-3/5">
              <div className="flex items-center space-x-2 mb-4">
                <span className="h-[2px] w-8 bg-brand-gold"></span>
                <span className="text-brand-red font-bold text-xs uppercase tracking-wider">{sambutanC.label}</span>
              </div>
              <h2 className="text-3xl md:text-5xl font-black text-brand-dark mb-6 leading-tight uppercase">
                {sambutanC.heading1} <br/>
                <span className="text-brand-red bg-gradient-to-r from-brand-red to-brand-red bg-clip-text text-transparent">{sambutanC.heading2}</span>
              </h2>
              <div className="relative">
                <span className="absolute -top-6 -left-4 text-brand-red/10 text-8xl font-serif select-none">“</span>
                <p className="text-gray-700 text-lg leading-relaxed mb-6 font-medium italic relative z-10">
                  {sambutanC.quote}
                </p>
              </div>
              <p className="text-gray-600 leading-relaxed mb-8">
                {sambutanC.text}
              </p>
              
              <div className="flex flex-wrap gap-4">
                <Link to="/profil" className="inline-flex items-center bg-brand-red hover:bg-red-800 text-white font-bold py-3 px-6 rounded-md shadow-lg shadow-brand-red/25 transition-all text-sm uppercase tracking-wide">
                  {sambutanC.ctaText} <ArrowRight className="ml-2" size={16} />
                </Link>
                <a href="#agenda" onClick={scrollToAgenda} className="inline-flex items-center border border-zinc-300 hover:border-brand-red hover:text-brand-red font-bold py-3 px-6 rounded-md transition-all text-sm text-gray-700 uppercase tracking-wide">
                  Lihat Agenda Partai
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Blog / Berita Terbaru */}
      <section className="py-24 bg-gray-50 border-t border-gray-200">
        <div className="container mx-auto px-4 md:px-8">
          <div className="flex justify-between items-end mb-12">
            <div>
              <span className="text-brand-red font-bold tracking-widest uppercase mb-2 block">{blogC.label}</span>
              <h2 className="text-4xl font-black text-brand-dark">{blogC.heading1} <br/>{blogC.heading2} <span className="text-brand-red">{blogC.headingHighlight}</span></h2>
            </div>
            <Link to="/kabar" className="hidden md:inline-flex bg-white border-2 border-brand-red text-brand-red font-bold hover:bg-brand-red hover:text-white transition-colors px-6 py-3 rounded-sm uppercase tracking-wider text-sm items-center">
              {blogC.ctaText}
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {(latestArticles.length > 0
              ? latestArticles.slice(0, 3).map((a) => ({
                  title: a.title,
                  slug: a.slug,
                  img: a.imageUrl || PLACEHOLDER_IMG,
                  category: a.category,
                  views: a.views || 0,
                  date: new Date(a.createdAt),
                  tags: (a.tags || '').split(',').map(t => t.trim()).filter(Boolean).slice(0, 3),
                }))
              : fallbackBlogs
            ).map((blog: any, i: number) => (
              <motion.div
                key={blog.slug || i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="bg-white rounded-sm overflow-hidden shadow-lg group"
              >
                <div className="relative h-56 overflow-hidden">
                  <img src={blog.img} alt={blog.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                  <div className="absolute top-4 right-4 bg-brand-red text-white text-center py-1 px-3 rounded-sm shadow-md">
                    <span className="block text-xl font-black leading-none">{blog.date.getDate()}</span>
                    <span className="block text-xs uppercase">{blog.date.toLocaleDateString('id-ID', { month: 'short' })}</span>
                  </div>
                </div>
                <div className="p-6 relative">
                  <div className="flex items-center text-xs text-gray-400 font-bold uppercase tracking-wider mb-3">
                    <Link to={`/kabar?category=${encodeURIComponent(blog.category)}`} className="text-brand-red mr-2 hover:text-red-700 hover:underline">
                {blog.category}
              </Link>
              <span className="ml-auto inline-flex items-center gap-1 text-gray-500 font-semibold normal-case tracking-normal">
                <Eye size={13} /> {blog.views || 0}
              </span>
                  </div>
                  <h3 className="font-bold text-xl text-brand-dark group-hover:text-brand-red transition-colors leading-tight mb-3">
                    <Link to={blog.slug ? `/kabar/${blog.slug}` : '#'}>{blog.title}</Link>
                  </h3>
                  {/* Tagar */}
                  {blog.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {blog.tags.map((t: any) => (
                        <span
                          key={t}
                          className="inline-flex items-center gap-0.5 px-2 py-0.5 bg-red-50 text-red-700 border border-red-200 rounded-full text-[10px] font-bold uppercase tracking-wide cursor-pointer hover:bg-brand-red hover:text-white hover:border-brand-red transition-colors"
                        >
                          <Tag size={9} />{t}
                        </span>
                      ))}
                    </div>
                  )}
                  <Link
                    to={blog.slug ? `/kabar/${blog.slug}` : '#'}
                    className="text-brand-dark font-bold hover:text-brand-red transition-colors inline-flex items-center text-sm uppercase tracking-widest border-b-2 border-brand-red pb-1"
                  >
                    Selengkapnya <ArrowRight size={14} className="ml-1.5" />
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
          
          <div className="mt-8 text-center md:hidden">
            <Link to="/kabar" className="inline-flex bg-white border-2 border-brand-red text-brand-red font-bold hover:bg-brand-red hover:text-white transition-colors px-6 py-3 rounded-sm uppercase tracking-wider text-sm items-center">
              {blogC.ctaText}
            </Link>
          </div>
        </div>
      </section>

      {/* 3b. Berita Nasional DPP */}
      <section className="py-20 bg-white border-t border-gray-200">
        <div className="container mx-auto px-4 md:px-8">
          <div className="flex justify-between items-end mb-10">
            <div>
              <span className="text-brand-red font-bold tracking-widest uppercase mb-2 block">DPP PDI Perjuangan</span>
              <h2 className="text-3xl md:text-4xl font-black text-brand-dark uppercase tracking-tight">
                Berita <span className="text-brand-red">Nasional</span>
              </h2>
            </div>
            <a
              href="https://pdiperjuangan.id/berita-nasional"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden md:inline-flex items-center gap-1 text-sm font-bold text-brand-red hover:text-red-800 transition-colors uppercase tracking-wider"
            >
              Semua Berita <ArrowRight size={16} />
            </a>
          </div>

          {nasional.length === 0 ? (
            <div className="text-center py-10 text-gray-400 text-sm">Berita nasional belum tersedia saat ini.</div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {nasional.map((n) => (
                <a
                  key={n.slug}
                  href={`https://pdiperjuangan.id/artikel-detail/${n.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group bg-white rounded-xl overflow-hidden border border-zinc-100 shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-zinc-100">
                    <img
                      src={n.image}
                      alt={n.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      onError={(e) => ((e.target as HTMLImageElement).src = '/logopdip.png')}
                    />
                  </div>
                  <div className="p-4">
                    <h3
                      className="text-sm font-bold text-brand-dark group-hover:text-brand-red transition-colors leading-snug"
                      style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' } as React.CSSProperties}
                    >
                      {n.title}
                    </h3>
                    <div className="flex items-center justify-between mt-3 text-xs text-gray-400">
                      <span className="truncate mr-2">{n.author}</span>
                      <span className="shrink-0">{fmtNasionalDate(n.date)}</span>
                    </div>
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 3. About Us Section */}
      <section className="py-24 bg-white">
        <div className="container mx-auto px-4 md:px-8">
          <div className="flex flex-col md:flex-row gap-16 items-center">
            <div className="w-full md:w-1/2 relative">
              <div className="relative">
                <div className="absolute inset-0 bg-brand-red translate-x-4 -translate-y-4 rounded-sm z-0"></div>
                <img src={tentangC.img} alt="About" className="relative z-10 w-full rounded-sm shadow-2xl border-l-8 border-brand-red" />
              </div>
            </div>
            <div className="w-full md:w-1/2">
              <span className="text-brand-red font-bold tracking-widest uppercase mb-2 block">{tentangC.label}</span>
              <h2 className="text-4xl md:text-5xl font-black text-brand-dark mb-6 leading-tight">{tentangC.heading}</h2>
              <p className="text-gray-600 mb-8 text-lg">
                {tentangC.text}
              </p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10">
                {(tentangC.checks || []).map((check: string, i: number) => (
                  <div key={i} className="flex items-start space-x-3">
                    <CheckCircle2 className="text-brand-red mt-1 flex-shrink-0" size={20} />
                    <span className="font-bold text-gray-800">{check}</span>
                  </div>
                ))}
              </div>

              <Link to="/profil" className="inline-flex items-center text-brand-dark font-bold hover:text-brand-red transition-colors uppercase tracking-wider">
                {tentangC.ctaText} <ArrowRight className="ml-2" size={18} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Event & Countdown Section */}
      <section id="agenda" className="scroll-mt-20 bg-brand-dark text-white py-20 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-1/2 h-full opacity-10">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full fill-current text-white"><polygon points="0,100 100,0 100,100"/></svg>
        </div>
        <div className="container mx-auto px-4 md:px-8 relative z-10 flex flex-col md:flex-row items-center justify-between">
          <div className="md:w-1/2 mb-10 md:mb-0">
            <span className="text-brand-red font-bold uppercase tracking-widest block mb-3 flex items-center"><Calendar size={18} className="mr-2" /> {agendaC.label}</span>
            <h3 className="text-3xl font-bold mb-2">{agendaC.date}</h3>
            <h2 className="text-4xl md:text-5xl font-black mb-4 uppercase text-brand-red drop-shadow-md">{agendaC.title}</h2>
            <p className="text-xl text-gray-300">{agendaC.location}</p>
          </div>
          
          <div className="md:w-1/2 flex justify-center md:justify-end gap-4 md:gap-6 text-center">
            {[
              { label: 'Hari', value: timeLeft.days },
              { label: 'Jam', value: timeLeft.hours },
              { label: 'Menit', value: timeLeft.minutes },
              { label: 'Detik', value: timeLeft.seconds }
            ].map((item, i) => (
              <div key={i} className="flex flex-col items-center">
                <div className="w-16 h-16 md:w-24 md:h-24 bg-white/10 backdrop-blur-sm border border-white/20 rounded-md flex items-center justify-center text-3xl md:text-5xl font-black mb-2 shadow-lg">
                  {item.value.toString().padStart(2, '0')}
                </div>
                <span className="uppercase tracking-wider text-xs md:text-sm text-gray-300 font-bold">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4b. Media Sosial — URL dari Pengaturan (cms_topbar/cms_footer), hanya ikon dengan URL yang tampil */}
      <section className="py-12 bg-brand-dark text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-red/15 via-transparent to-brand-gold/10 pointer-events-none"></div>
        <div className="container mx-auto px-4 md:px-8 relative">
          <div className="flex flex-wrap justify-center gap-4">
            {SOCIAL_ICONS.filter((s) => socialUrl[s.name]).map((s) => (
              <a
                key={s.name}
                href={socialUrl[s.name]}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`DPC PDI Perjuangan Banjarnegara di ${s.name}`}
                title={s.name}
                className={`w-14 h-14 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-white transition-all duration-300 hover:scale-110 hover:border-transparent hover:shadow-lg ${s.hover}`}
              >
                <svg className="w-6 h-6" fill="currentColor" viewBox={s.viewBox} aria-hidden="true">
                  <path d={s.path} />
                </svg>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Focus Areas / Programs */}
      <section className="py-24 bg-gray-50">
        <div className="container mx-auto px-4 md:px-8 text-center">
          <span className="text-brand-red font-bold tracking-widest uppercase mb-2 block">{programsC.label}</span>
          <h2 className="text-4xl md:text-5xl font-black text-brand-dark mb-16">{programsC.heading1} <span className="text-brand-red">{programsC.heading2}</span></h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {(programsC.items || []).map((program: any, i: number) => (
              <div key={i} className="group cursor-pointer">
                <div className="overflow-hidden rounded-sm mb-6 shadow-md relative h-64">
                  <img src={program.img} alt={program.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                  <div className="absolute inset-0 bg-brand-red/80 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Plus size={40} className="text-white" />
                  </div>
                </div>
                <h3 className="font-bold text-xl text-brand-dark group-hover:text-brand-red transition-colors leading-tight">{program.title}</h3>
                <p className="text-gray-500 mt-3 text-sm line-clamp-3">{program.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Instagram Feed Grid Section (Features inspired by Purbalingga Website) */}
      <section className="py-20 bg-zinc-50 border-t border-b border-zinc-100">
        <div className="container mx-auto px-4 md:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center mb-12 gap-4">
            <div className="flex items-center gap-4">
              <div className="bg-brand-red/10 p-3 rounded-full text-brand-red">
                <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.051.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/>
                </svg>
              </div>
              <div>
                <h3 className="text-2xl font-black text-brand-dark uppercase tracking-tight">{igC.heading}</h3>
                <p className="text-gray-500 text-sm">{igC.subtitle}</p>
              </div>
            </div>
            <a
              href={igC.profileUrl}
              target="_blank"
              rel="noopener noreferrer" 
              className="bg-zinc-950 hover:bg-brand-red text-white font-bold py-3 px-6 rounded-md transition-all text-sm uppercase tracking-wider flex items-center"
            >
              Follow Instagram
            </a>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {(igC.posts || []).map((post: any, index: number) => (
              <a
                key={index}
                href={igC.profileUrl}
                target="_blank"
                rel="noopener noreferrer" 
                className="group relative aspect-square rounded-xl overflow-hidden bg-zinc-900 shadow-md border border-zinc-200"
              >
                <img 
                  src={post.img} 
                  alt={post.text} 
                  className="w-full h-full object-cover group-hover:scale-110 transition duration-500 opacity-90 group-hover:opacity-100" 
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition duration-300 flex flex-col justify-end p-4">
                  <span className="text-white text-xs font-bold leading-tight">{post.text}</span>
                  <span className="text-brand-gold text-[10px] uppercase font-bold tracking-widest mt-1">{igC.handle}</span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* 6. FAQ Section */}
      <section className="py-24 bg-white">
        <div className="container mx-auto px-4 md:px-8">
          <div className="flex flex-col lg:flex-row gap-16">
            <div className="lg:w-1/3">
              <span className="text-brand-red font-bold tracking-widest uppercase mb-2 block">{faqC.label}</span>
              <h2 className="text-4xl font-black text-brand-dark mb-6">{faqC.heading1} <br/>{faqC.heading2} <span className="text-brand-red">{faqC.heading3}</span></h2>
              <p className="text-gray-600 mb-8">
                {faqC.intro}
              </p>
              <Link to="/kontak" className="bg-brand-dark hover:bg-black text-white font-bold py-3 px-8 rounded-sm transition-colors inline-block uppercase tracking-wider text-sm">
                Hubungi Kami
              </Link>
            </div>
            
            <div className="lg:w-2/3">
              <div className="space-y-4">
                {(faqC.items || []).map((faq: any, i: number) => (
                  <div key={i} className="border border-gray-200 rounded-sm overflow-hidden">
                    <button 
                      className={`w-full text-left px-6 py-4 font-bold text-lg flex justify-between items-center transition-colors ${activeFaq === i ? 'bg-brand-red text-white' : 'bg-gray-50 text-brand-dark hover:bg-gray-100'}`}
                      onClick={() => setActiveFaq(activeFaq === i ? null : i)}
                    >
                      {faq.q}
                      <span className={`transform transition-transform ${activeFaq === i ? 'rotate-45' : ''}`}><Plus size={20} /></span>
                    </button>
                    <AnimatePresence>
                      {activeFaq === i && (
                        <motion.div 
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="p-6 text-gray-600 bg-white">
                            {faq.a}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
};

export default Home;
