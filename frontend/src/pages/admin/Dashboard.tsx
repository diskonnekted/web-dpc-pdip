import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Newspaper, UserPlus, MessageSquare, Users, Users2,
  ArrowUpRight, ArrowRight, Plus, CalendarClock, Clock, CheckCircle2,
  ShieldCheck, LayoutDashboard, Loader2, Eye, TrendingUp, Activity, Globe,
} from 'lucide-react';
import PetaAnggota from '../../components/PetaAnggota';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api';

interface Stats {
  articles: number;
  publishedArticles: number;
  kipPip: number;
  members: number;
  aspirations: number;
  pendingKip: number;
  pendingMembers: number;
  unreadAspirations: number;
  users: number;
  byRole: Record<string, number>;
  structures: number;
  coreStructures: number;
  categories: number;
  latestArticles: { id: number; title: string; category: string; isPublished: boolean; createdAt: string }[];
  latestMembers: { id: number; fullName: string; profession: string; status: string; createdAt: string }[];
  latestAspirations: { id: number; senderName: string; category: string; status: string; createdAt: string }[];
  articlesByCategory: { category: string; count: number }[];
  totalViews: number;
  visits: { total: number; today: number; week: number; month: number };
  visitsByDay: { day: string; count: number }[];
  topPages: { path: string; count: number }[];
  topReferrers: { referrer: string; count: number }[];
  topArticles: { id: number; title: string; slug: string; views: number }[];
}

const BULAN_ID = ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember'];

const parseAgendaDate = (s: string): Date | null => {
  const m = /(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})(?:[,\s]+(\d{1,2}):(\d{2}))?/.exec(s || '');
  if (!m) return null;
  const month = BULAN_ID.indexOf(m[2].toLowerCase());
  if (month < 0) return null;
  const hh = m[4] ? Number(m[4]) : 0;
  return new Date(Date.UTC(Number(m[3]), month, Number(m[1]), hh - 7, m[5] ? Number(m[5]) : 0));
};

const getDiff = (target: Date | null) => {
  if (!target) return null;
  const diff = Math.max(0, target.getTime() - Date.now());
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor(diff / 3600000) % 24,
    minutes: Math.floor(diff / 60000) % 60,
    seconds: Math.floor(diff / 1000) % 60,
  };
};

const fmtTanggal = (iso: string) =>
  new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));

// Label ramah untuk path halaman yang dilacak
const PAGE_LABELS: [RegExp, string][] = [
  [/^\/kabar\/.+/, 'Halaman Artikel'],
  [/^\/kabar$/, 'Berita'],
  [/^\/$/, 'Beranda'],
  [/^\/galeri$/, 'Galeri'],
  [/^\/multimedia$/, 'Multimedia'],
  [/^\/gabung$/, 'Gabung'],
  [/^\/profil$/, 'Profil'],
  [/^\/kontak$/, 'Kontak'],
  [/^\/layanan-kip-pip$/, 'KIP/PIP'],
  [/^\/aspirasi$/, 'Aspirasi'],
];
const pageLabel = (p: string) => {
  const hit = PAGE_LABELS.find(([re]) => re.test(p));
  return hit ? hit[1] : p;
};

const hostOf = (ref: string) => {
  if (ref === 'Langsung (Direct)') return ref;
  try {
    return new URL(ref).hostname;
  } catch {
    return ref;
  }
};

const fmtDay = (iso: string) =>
  new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(new Date(iso + 'T00:00:00'));

// Grafik garis kunjungan harian (SVG custom, tanpa dependensi chart)
const VisitChart = ({ data }: { data: { day: string; count: number }[] }) => {
  if (!data.length) return null;
  const W = 620, H = 200, P = 30;
  const max = Math.max(...data.map((d) => d.count), 1);
  const step = (W - P * 2) / Math.max(1, data.length - 1);
  const pts = data.map((d, i) => [P + i * step, H - P - (d.count / max) * (H - P * 2)] as const);
  const line = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `${line} L${(P + (data.length - 1) * step).toFixed(1)},${H - P} L${P},${H - P} Z`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Grafik kunjungan harian">
      <defs>
        <linearGradient id="visitFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#D41F26" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#D41F26" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <line
          key={f}
          x1={P} x2={W - P}
          y1={H - P - f * (H - P * 2)} y2={H - P - f * (H - P * 2)}
          stroke="#d4d4d8" strokeDasharray="3 3"
        />
      ))}
      <path d={area} fill="url(#visitFill)" />
      <path d={line} fill="none" stroke="#D41F26" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3.2" fill="#D41F26">
          <title>{`${fmtDay(data[i].day)}: ${data[i].count} kunjungan`}</title>
        </circle>
      ))}
      {data.map((d, i) =>
        i % 3 === 0 || i === data.length - 1 ? (
          <text key={d.day} x={P + i * step} y={H - 8} textAnchor="middle" fontSize="10" fill="#9ca3af">
            {fmtDay(d.day)}
          </text>
        ) : null
      )}
      <text x={P} y={14} fontSize="10" fill="#9ca3af">{`maks ${max}/hari`}</text>
    </svg>
  );
};

const sapaan = () => {
  const h = new Date().getHours();
  if (h < 11) return 'Selamat pagi';
  if (h < 15) return 'Selamat siang';
  if (h < 19) return 'Selamat sore';
  return 'Selamat malam';
};

const ROLE_LABEL: Record<string, string> = {
  admin: 'Administrator',
  pengurus: 'Pengurus',
  kader: 'Kader',
  genz: 'Anggota GenZ',
};

const Dashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [agenda, setAgenda] = useState<{ date: string; title: string; location: string } | null>(null);
  const [countdown, setCountdown] = useState<{ days: number; hours: number; minutes: number; seconds: number } | null>(null);

  const name = localStorage.getItem('admin_name') || 'Admin';
  const role = localStorage.getItem('admin_role') || '';

  useEffect(() => {
    const token = localStorage.getItem('admin_token') || '';
    Promise.all([
      fetch(`${API_URL}/dashboard/stats`, { headers: { Authorization: `Bearer ${token}` } }),
      fetch(`${API_URL}/settings`),
    ])
      .then(async ([statsRes, settingsRes]) => {
        // Sesi kedaluwarsa → bersihkan & minta login ulang (bukan pesan gagal generik)
        if (statsRes.status === 401) {
          ['admin_token', 'admin_username', 'admin_name', 'admin_role', 'admin_avatar'].forEach((k) =>
            localStorage.removeItem(k)
          );
          navigate('/login', { state: { expired: true } });
          return;
        }
        if (!statsRes.ok) throw new Error('Gagal memuat statistik dasbor');
        setStats(await statsRes.json());
        const s = await settingsRes.json();
        if (s.cms_agenda) setAgenda(s.cms_agenda);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!agenda) return;
    const target = parseAgendaDate(agenda.date);
    setCountdown(getDiff(target));
    const t = setInterval(() => setCountdown(getDiff(parseAgendaDate(agenda.date))), 1000);
    return () => clearInterval(t);
  }, [agenda]);

  const maxCat = stats?.articlesByCategory.reduce((m, c) => Math.max(m, c.count), 0) || 0;
  const maxArtViews = Math.max(...(stats?.topArticles.map((a) => a.views) || [0]), 1);
  const maxPageViews = Math.max(...(stats?.topPages.map((p) => p.count) || [0]), 1);
  const maxRefCount = Math.max(...(stats?.topReferrers.map((r) => r.count) || [0]), 1);

  const statCards = stats ? [
    {
      label: 'Berita', value: stats.articles, sub: `${stats.publishedArticles} terpublikasi`,
      icon: Newspaper, color: 'from-red-500 to-rose-600', to: '/admin/berita',
    },
    {
      label: 'Pendaftar KIP/PIP', value: stats.kipPip, sub: `${stats.pendingKip} menunggu verifikasi`,
      icon: UserPlus, color: 'from-amber-500 to-orange-600', to: '/admin/kip-pip',
    },
    {
      label: 'Anggota Baru', value: stats.members, sub: `${stats.pendingMembers} menunggu verifikasi`,
      icon: ShieldCheck, color: 'from-emerald-500 to-teal-600', to: '/admin/gabung',
    },
    {
      label: 'Aspirasi', value: stats.aspirations, sub: `${stats.unreadAspirations} belum dibaca`,
      icon: MessageSquare, color: 'from-violet-500 to-purple-600', to: '/admin/aspirasi',
    },
    {
      label: 'Pengguna', value: stats.users,
      sub: `${stats.byRole.admin || 0} admin · ${stats.byRole.pengurus || 0} pengurus · ${stats.byRole.kader || 0} kader · ${stats.byRole.genz || 0} genz`,
      icon: Users, color: 'from-sky-500 to-blue-600', to: '/admin/user',
    },
    {
      label: 'Pengurus DPC', value: stats.structures, sub: `${stats.coreStructures} inti · ${stats.categories} kategori berita`,
      icon: Users2, color: 'from-fuchsia-500 to-pink-600', to: '/admin/struktur',
    },
  ] : [];

  const quickActions = [
    { label: 'Tulis Berita', icon: Plus, to: '/admin/berita', primary: true },
    { label: 'Edit Konten Landing', icon: LayoutDashboard, to: '/admin/konten-landing' },
    { label: 'Struktur Organisasi', icon: Users2, to: '/admin/struktur' },
    { label: 'Manajemen User', icon: Users, to: '/admin/user', adminOnly: true },
  ];

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[60vh]">
        <Loader2 className="animate-spin text-brand-red" size={32} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8">
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 space-y-6">
      {/* Banner sambutan */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-red via-red-700 to-red-900 text-white p-6 md:p-8">
        <div className="absolute inset-0 opacity-10 bg-[url('/logopdip.png')] bg-right bg-no-repeat bg-contain pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-white/70 text-sm font-medium">{sapaan()},</p>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight">{name}</h1>
            <div className="flex items-center gap-2 mt-2">
              <span className="inline-flex items-center gap-1 bg-white/15 border border-white/25 px-2.5 py-0.5 rounded-full text-xs font-semibold">
                <ShieldCheck size={12} />
                {ROLE_LABEL[role] || role}
              </span>
              <span className="text-white/70 text-sm">
                {new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())}
              </span>
            </div>
          </div>
          {agenda && (
            <button
              onClick={() => navigate('/admin/konten-landing')}
              className="self-start md:self-end text-left bg-white/10 hover:bg-white/20 border border-white/25 rounded-xl px-4 py-3 transition-colors"
              title="Edit di Konten Landing"
            >
              <span className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-white/70 font-bold">
                <CalendarClock size={12} /> Agenda Terdekat
              </span>
              <span className="block font-bold text-sm mt-0.5">{agenda.title}</span>
              <span className="text-white/70 text-xs">{agenda.date}</span>
            </button>
          )}
        </div>
      </div>

      {/* Kartu statistik */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map((c) => (
          <button
            key={c.label}
            onClick={() => navigate(c.to)}
            className="group text-left bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 p-5 hover:shadow-md hover:-translate-y-0.5 transition-all"
          >
            <div className="flex items-start justify-between">
              <div className={`w-11 h-11 rounded-lg bg-gradient-to-br ${c.color} text-white flex items-center justify-center shadow-sm`}>
                <c.icon size={20} />
              </div>
              <ArrowUpRight size={16} className="text-gray-300 group-hover:text-brand-red transition-colors" />
            </div>
            <p className="mt-4 text-3xl font-black text-gray-800 dark:text-white leading-none">{c.value}</p>
            <p className="mt-1 text-sm font-semibold text-gray-600 dark:text-gray-300">{c.label}</p>
            <p className="text-xs text-gray-400 mt-0.5">{c.sub}</p>
          </button>
        ))}
      </div>

      {/* ===== Analitik kunjungan ===== */}
      {stats && (
      <div className="space-y-4">
        <h2 className="font-bold text-gray-800 dark:text-white flex items-center gap-2 text-lg">
          <Activity size={20} className="text-brand-red" /> Analitik Kunjungan
        </h2>

        {/* Tile ringkas */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { label: 'Kunjungan Hari Ini', value: stats.visits.today, icon: <Eye size={18} />, color: 'from-red-600 to-rose-500' },
            { label: '7 Hari Terakhir', value: stats.visits.week, icon: <TrendingUp size={18} />, color: 'from-orange-500 to-amber-500' },
            { label: '30 Hari Terakhir', value: stats.visits.month, icon: <CalendarClock size={18} />, color: 'from-sky-600 to-cyan-500' },
            { label: 'Total Kunjungan', value: stats.visits.total, icon: <Globe size={18} />, color: 'from-emerald-600 to-teal-500' },
            { label: 'Pembacaan Artikel', value: stats.totalViews, icon: <Newspaper size={18} />, color: 'from-violet-600 to-purple-500' },
          ].map((t) => (
            <div key={t.label} className="bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 p-4">
              <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${t.color} text-white flex items-center justify-center`}>
                {t.icon}
              </div>
              <p className="mt-2.5 text-2xl font-black text-gray-800 dark:text-white leading-none">{t.value.toLocaleString('id-ID')}</p>
              <p className="mt-1 text-xs font-semibold text-gray-500 dark:text-gray-400">{t.label}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Grafik 14 hari */}
          <div className="lg:col-span-2 bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 p-6">
            <h3 className="font-bold text-gray-800 dark:text-white mb-4">Kunjungan 14 Hari Terakhir</h3>
            <VisitChart data={stats.visitsByDay} />
          </div>

          {/* Artikel terbanyak */}
          <div className="bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-800 dark:text-white">Artikel Terbanyak</h3>
              <Eye size={16} className="text-brand-red" />
            </div>
            {stats.topArticles.length > 0 ? (
              <div className="space-y-3">
                {stats.topArticles.map((a, i) => (
                  <div key={a.id}>
                    <button
                      onClick={() => navigate(`/kabar/${a.slug}`)}
                      className="w-full text-left group flex items-start gap-2"
                      title="Lihat artikel di halaman publik"
                    >
                      <span className="shrink-0 w-5 h-5 rounded-full bg-brand-red/10 text-brand-red text-[11px] font-bold flex items-center justify-center mt-0.5">
                        {i + 1}
                      </span>
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-200 group-hover:text-brand-red transition-colors truncate">
                        {a.title}
                      </span>
                    </button>
                    <div className="flex items-center gap-2 mt-1.5 ml-7">
                      <div className="h-2 flex-1 bg-gray-100 dark:bg-zinc-700 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-red-600 to-rose-400 transition-all duration-700"
                          style={{ width: `${Math.max(5, (a.views / maxArtViews) * 100)}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-gray-500 dark:text-gray-400 flex items-center gap-1">
                        <Eye size={11} /> {a.views}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400 py-4 text-center">Belum ada artikel yang dibaca.</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Halaman terpopuler */}
          <div className="bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 p-6">
            <h3 className="font-bold text-gray-800 dark:text-white mb-4">Halaman Terpopuler</h3>
            {stats.topPages.length > 0 ? (
              <div className="space-y-2.5">
                {stats.topPages.map((p) => (
                  <div key={p.path} className="flex items-center gap-3">
                    <span className="text-sm text-gray-700 dark:text-gray-300 w-32 shrink-0 truncate" title={p.path}>
                      {pageLabel(p.path)}
                    </span>
                    <div className="h-2.5 flex-1 bg-gray-100 dark:bg-zinc-700 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-600 to-cyan-400 transition-all duration-700"
                        style={{ width: `${Math.max(5, (p.count / maxPageViews) * 100)}%` }}
                      />
                    </div>
                    <span className="text-xs font-bold text-gray-500 dark:text-gray-400 w-10 text-right">{p.count}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400 py-4 text-center">Belum ada data kunjungan. Data terkumpul mulai sekarang.</p>
            )}
          </div>

          {/* Sumber kunjungan */}
          <div className="bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 p-6">
            <h3 className="font-bold text-gray-800 dark:text-white mb-4">Sumber Kunjungan</h3>
            {stats.topReferrers.length > 0 ? (
              <div className="space-y-2.5">
                {stats.topReferrers.map((r) => (
                  <div key={r.referrer} className="flex items-center gap-3">
                    <span className="text-sm text-gray-700 dark:text-gray-300 w-40 shrink-0 truncate flex items-center gap-1.5" title={r.referrer}>
                      <Globe size={13} className="text-brand-red shrink-0" /> {hostOf(r.referrer)}
                    </span>
                    <div className="h-2.5 flex-1 bg-gray-100 dark:bg-zinc-700 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 transition-all duration-700"
                        style={{ width: `${Math.max(5, (r.count / maxRefCount) * 100)}%` }}
                      />
                    </div>
                    <span className="text-xs font-bold text-gray-500 dark:text-gray-400 w-10 text-right">{r.count}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400 py-4 text-center">Belum ada data sumber kunjungan.</p>
            )}
          </div>
        </div>
      </div>
      )}

      {/* Pemetaan anggota partai (peta dummy) */}
      <PetaAnggota />

      {/* Grafik kategori + countdown agenda */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-bold text-gray-800 dark:text-white flex items-center gap-2">
              <Newspaper size={18} className="text-brand-red" /> Berita per Kategori
            </h2>
            <button onClick={() => navigate('/admin/berita')} className="text-sm text-brand-red hover:underline flex items-center gap-1">
              Kelola <ArrowRight size={14} />
            </button>
          </div>
          {stats && stats.articlesByCategory.length > 0 ? (
            <div className="space-y-3.5">
              {stats.articlesByCategory.map((c) => (
                <div key={c.category}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium text-gray-700 dark:text-gray-300">{c.category}</span>
                    <span className="font-bold text-gray-800 dark:text-white">{c.count}</span>
                  </div>
                  <div className="h-2.5 bg-gray-100 dark:bg-zinc-700 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-red-600 to-rose-400 transition-all duration-700"
                      style={{ width: `${Math.max(6, (c.count / maxCat) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400 py-4 text-center">Belum ada berita. Mulai tulis berita pertama!</p>
          )}
        </div>

        {/* Agenda / countdown */}
        <div className="bg-brand-dark text-white rounded-xl shadow-sm p-6 flex flex-col">
          <h2 className="font-bold flex items-center gap-2">
            <CalendarClock size={18} className="text-brand-gold" /> Agenda Terdekat
          </h2>
          {agenda ? (
            <>
              <p className="mt-3 text-sm text-gray-400">{agenda.date}</p>
              <p className="font-bold mt-0.5">{agenda.title}</p>
              <p className="text-sm text-gray-400 mt-0.5">{agenda.location}</p>
              {countdown && countdown.days + countdown.hours + countdown.minutes + countdown.seconds > 0 ? (
                <div className="mt-auto pt-4">
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { v: countdown.days, l: 'Hari' },
                      { v: countdown.hours, l: 'Jam' },
                      { v: countdown.minutes, l: 'Menit' },
                      { v: countdown.seconds, l: 'Detik' },
                    ].map((b) => (
                      <div key={b.l} className="bg-white/10 rounded-lg py-2 text-center border border-white/10">
                        <p className="text-lg font-black text-brand-gold leading-none">{b.v}</p>
                        <p className="text-[10px] text-gray-400 mt-1">{b.l}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="mt-auto pt-4 flex items-center gap-1.5 text-brand-gold text-sm font-semibold">
                  <Clock size={14} /> Agenda sedang berlangsung / telah lewat
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-gray-400 mt-3">Belum ada agenda. Tambahkan di Konten Landing.</p>
          )}
        </div>
      </div>

      {/* Berita terbaru + aktivitas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-gray-800 dark:text-white">Berita Terbaru</h2>
            <button onClick={() => navigate('/admin/berita')} className="text-sm text-brand-red hover:underline flex items-center gap-1">
              Semua berita <ArrowRight size={14} />
            </button>
          </div>
          {stats && stats.latestArticles.length > 0 ? (
            <div className="divide-y divide-gray-100 dark:divide-zinc-700">
              {stats.latestArticles.map((a) => (
                <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-gray-800 dark:text-white truncate">{a.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{a.category} · {fmtTanggal(a.createdAt)}</p>
                  </div>
                  <span className={`flex-shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full ${
                    a.isPublished
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                      : 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                  }`}>
                    {a.isPublished ? 'Terbit' : 'Draft'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400 py-4 text-center">Belum ada berita.</p>
          )}
        </div>

        <div className="bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 p-6">
          <h2 className="font-bold text-gray-800 dark:text-white mb-4">Aktivitas Terbaru</h2>
          <div className="space-y-3">
            {stats?.latestMembers.map((m) => (
              <div key={`m${m.id}`} className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-300 flex items-center justify-center flex-shrink-0">
                  <UserPlus size={14} />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-800 dark:text-white truncate">{m.fullName}</p>
                  <p className="text-xs text-gray-400">Daftar anggota · {m.profession || '—'} · {fmtTanggal(m.createdAt)}</p>
                </div>
              </div>
            ))}
            {stats?.latestAspirations.map((a) => (
              <div key={`a${a.id}`} className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-full bg-violet-100 dark:bg-violet-900/40 text-violet-600 dark:text-violet-300 flex items-center justify-center flex-shrink-0">
                  <MessageSquare size={14} />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-800 dark:text-white truncate">{a.senderName}</p>
                  <p className="text-xs text-gray-400">Aspirasi {a.category} · {fmtTanggal(a.createdAt)}</p>
                </div>
              </div>
            ))}
            {stats && stats.latestMembers.length === 0 && stats.latestAspirations.length === 0 && (
              <p className="text-sm text-gray-400 py-4 text-center">Belum ada aktivitas.</p>
            )}
          </div>
        </div>
      </div>

      {/* Aksi cepat */}
      <div className="bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 p-6">
        <h2 className="font-bold text-gray-800 dark:text-white mb-4">Aksi Cepat</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {quickActions.filter(a => !a.adminOnly || role === 'admin').map((a) => (
            <button
              key={a.label}
              onClick={() => navigate(a.to)}
              className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-semibold transition-colors ${
                a.primary
                  ? 'bg-brand-red text-white hover:bg-red-700 shadow-sm shadow-red-200'
                  : 'border border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-gray-200 hover:border-brand-red hover:text-brand-red'
              }`}
            >
              <a.icon size={16} /> {a.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-1.5 text-xs text-gray-400 pb-2">
        <CheckCircle2 size={13} className="text-emerald-500" />
        Semua sistem berjalan normal · DPC PDI Perjuangan Banjarnegara
      </div>
    </div>
  );
};

export default Dashboard;
