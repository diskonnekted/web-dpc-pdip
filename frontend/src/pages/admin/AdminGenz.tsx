import React, { useEffect, useState } from 'react';
import { Film, Briefcase, BookOpen, Check, Plus, Trash2, AlertTriangle, Loader2, Save } from 'lucide-react';
import { saveContentSection } from '../../content/useContent';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface VideoItem { id: number; title: string; author: string; status: string; url: string; }
interface JobItem { id: number; title: string; biz: string; salary: string; }
interface VolunteerItem { id: number; title: string; date: string; loc: string; }
interface CourseItem { id: number; title: string; duration: string; xp: number; }

export default function AdminGenz() {
  const [activeTab, setActiveTab] = useState<'feed' | 'care' | 'academy'>('feed');

  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [volunteers, setVolunteers] = useState<VolunteerItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [newVideoTitle, setNewVideoTitle] = useState('');
  const [newVideoAuthor, setNewVideoAuthor] = useState('');
  const [newVideoUrl, setNewVideoUrl] = useState('');

  const [newJobTitle, setNewJobTitle] = useState('');
  const [newJobBiz, setNewJobBiz] = useState('');
  const [newJobSalary, setNewJobSalary] = useState('');

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    try {
      const res = await fetch(`${API_URL}/settings`);
      if (!res.ok) throw new Error('Gagal memuat konten Gen Z dari server.');
      const data = await res.json();
      const parse = (key: string): any => {
        try {
          const raw = typeof data[key] === 'string' ? JSON.parse(data[key]) : data[key];
          return raw ?? null;
        } catch {
          return null;
        }
      };
      setVideos(parse('cms_marhaen_feed')?.videos ?? []);
      setJobs(parse('cms_genz_care')?.jobs ?? []);
      setVolunteers(parse('cms_genz_care')?.volunteers ?? []);
      setCourses(parse('cms_genz_academy')?.courses ?? []);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat konten Gen Z.');
    } finally {
      setLoading(false);
    }
  };

  const persist = async (key: string, value: unknown) => {
    setSaving(true);
    setError(null);
    try {
      await saveContentSection(key, value, localStorage.getItem('admin_token') || '');
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) {
      setError(
        e instanceof Error && /401|sesi/i.test(e.message)
          ? 'Sesi berakhir — silakan login ulang lalu simpan lagi.'
          : 'Gagal menyimpan ke server. Perubahan belum tersimpan.'
      );
    } finally {
      setSaving(false);
    }
  };

  // Handlers — setiap perubahan langsung disimpan ke CMS (settings)
  const handleApproveVideo = async (id: number) => {
    const next = videos.map((v) => (v.id === id ? { ...v, status: 'Published' } : v));
    setVideos(next);
    await persist('cms_marhaen_feed', { videos: next });
  };

  const handleDeleteVideo = async (id: number) => {
    const next = videos.filter((v) => v.id !== id);
    setVideos(next);
    await persist('cms_marhaen_feed', { videos: next });
  };

  const handleAddVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVideoTitle || !newVideoAuthor) return;
    const next: VideoItem[] = [
      ...videos,
      {
        id: Date.now(),
        title: newVideoTitle,
        author: newVideoAuthor.startsWith('@') ? newVideoAuthor : `@${newVideoAuthor}`,
        status: newVideoUrl ? 'Published' : 'Pending Review',
        url: newVideoUrl,
      },
    ];
    setVideos(next);
    setNewVideoTitle('');
    setNewVideoAuthor('');
    setNewVideoUrl('');
    await persist('cms_marhaen_feed', { videos: next });
  };

  const handleAddJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newJobTitle || !newJobBiz) return;
    const next: JobItem[] = [
      ...jobs,
      { id: Date.now(), title: newJobTitle, biz: newJobBiz, salary: newJobSalary || 'Project-based' },
    ];
    setJobs(next);
    setNewJobTitle('');
    setNewJobBiz('');
    setNewJobSalary('');
    await persist('cms_genz_care', { jobs: next, volunteers });
  };

  const handleDeleteJob = async (id: number) => {
    const next = jobs.filter((j) => j.id !== id);
    setJobs(next);
    await persist('cms_genz_care', { jobs: next, volunteers });
  };

  const handleDeleteVolunteer = async (id: number) => {
    const next = volunteers.filter((v) => v.id !== id);
    setVolunteers(next);
    await persist('cms_genz_care', { jobs, volunteers: next });
  };

  const inputCls =
    'bg-white dark:bg-zinc-800 border dark:border-zinc-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/50';

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-200">Kelola Fitur Gen Z</h1>
          <p className="text-sm text-gray-500">Moderasi video feed, atur portal lowongan kerja, pelatihan, dan kegiatan kerelawanan.</p>
        </div>
        {saving && (
          <span className="flex items-center gap-2 text-xs text-gray-500">
            <Loader2 size={14} className="animate-spin" /> Menyimpan…
          </span>
        )}
        {saved && !saving && (
          <span className="flex items-center gap-1.5 text-xs text-green-600 font-semibold">
            <Save size={14} /> Tersimpan
          </span>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-2 text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-lg px-3 py-2">
          <AlertTriangle size={14} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-white dark:bg-zinc-800 rounded-xl p-8 text-center text-gray-500 flex items-center justify-center gap-2">
          <Loader2 size={18} className="animate-spin" /> Memuat konten…
        </div>
      ) : (
        <>
          {/* Tabs */}
          <div className="flex flex-wrap border-b border-gray-200 dark:border-zinc-700">
            <button
              onClick={() => setActiveTab('feed')}
              className={`py-3 px-6 font-semibold text-sm border-b-2 transition-colors flex items-center gap-2 ${
                activeTab === 'feed'
                  ? 'border-brand-red text-brand-red'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <Film size={16} /> Marhaen Feed (Video)
            </button>
            <button
              onClick={() => setActiveTab('care')}
              className={`py-3 px-6 font-semibold text-sm border-b-2 transition-colors flex items-center gap-2 ${
                activeTab === 'care'
                  ? 'border-brand-red text-brand-red'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <Briefcase size={16} /> Gen Z Care (Job & Volunteer)
            </button>
            <button
              onClick={() => setActiveTab('academy')}
              className={`py-3 px-6 font-semibold text-sm border-b-2 transition-colors flex items-center gap-2 ${
                activeTab === 'academy'
                  ? 'border-brand-red text-brand-red'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <BookOpen size={16} /> Marhaen Academy
            </button>
          </div>

          {/* Tab Content */}
          <div className="bg-white dark:bg-zinc-800 rounded-xl p-6 shadow-sm border dark:border-zinc-700">
            {/* Tab 1: Marhaen Feed */}
            {activeTab === 'feed' && (
              <div className="space-y-8">
                <form onSubmit={handleAddVideo} className="p-4 bg-gray-50 dark:bg-zinc-800 rounded-xl border dark:border-zinc-700 space-y-4">
                  <h3 className="font-bold text-gray-700 dark:text-gray-300 flex items-center gap-2"><Plus size={18} /> Tambah Video Edukasi Baru</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <input type="text" placeholder="Judul Video" value={newVideoTitle} onChange={(e) => setNewVideoTitle(e.target.value)} className={inputCls} required />
                    <input type="text" placeholder="Pembuat (@username)" value={newVideoAuthor} onChange={(e) => setNewVideoAuthor(e.target.value)} className={inputCls} required />
                    <input type="text" placeholder="URL Video (.mp4) — kosong = Pending Review" value={newVideoUrl} onChange={(e) => setNewVideoUrl(e.target.value)} className={inputCls} />
                  </div>
                  <button type="submit" disabled={saving} className="px-5 py-2 bg-brand-red text-white text-sm font-bold rounded-lg hover:bg-red-700 disabled:opacity-60 transition-colors">
                    Tambah Video
                  </button>
                </form>

                <div className="space-y-4">
                  <h3 className="font-bold text-gray-800 dark:text-gray-300">Daftar Unggahan Video (UGC)</h3>
                  {videos.length === 0 ? (
                    <p className="text-sm text-gray-500">Belum ada video.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm text-gray-500 dark:text-gray-400">
                        <thead className="bg-gray-50 dark:bg-zinc-900/50 text-gray-700 dark:text-gray-300 uppercase text-xs">
                          <tr>
                            <th className="px-6 py-3">Judul</th>
                            <th className="px-6 py-3">Kreator</th>
                            <th className="px-6 py-3">Status</th>
                            <th className="px-6 py-3 text-right">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-zinc-700">
                          {videos.map((v) => (
                            <tr key={v.id} className="hover:bg-gray-50 dark:hover:bg-zinc-700/30">
                              <td className="px-6 py-4 font-semibold text-gray-800 dark:text-gray-200">{v.title}</td>
                              <td className="px-6 py-4 text-brand-red font-semibold">{v.author}</td>
                              <td className="px-6 py-4">
                                <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                                  v.status === 'Published'
                                    ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                                    : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
                                }`}>
                                  {v.status}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-right flex justify-end gap-2">
                                {v.status === 'Pending Review' && (
                                  <button
                                    onClick={() => handleApproveVideo(v.id)}
                                    disabled={saving}
                                    className="p-1.5 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 disabled:opacity-60 transition-colors"
                                    title="Setujui Video"
                                  >
                                    <Check size={16} />
                                  </button>
                                )}
                                <button
                                  onClick={() => handleDeleteVideo(v.id)}
                                  disabled={saving}
                                  className="p-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 disabled:opacity-60 transition-colors"
                                  title="Hapus Video"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Tab 2: Gen Z Care */}
            {activeTab === 'care' && (
              <div className="space-y-8">
                <form onSubmit={handleAddJob} className="p-4 bg-gray-50 dark:bg-zinc-800 rounded-xl border dark:border-zinc-700 space-y-4">
                  <h3 className="font-bold text-gray-700 dark:text-gray-300 flex items-center gap-2"><Plus size={18} /> Tambah Lowongan Kerja Baru (Berdikari)</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <input type="text" placeholder="Posisi Pekerjaan" value={newJobTitle} onChange={(e) => setNewJobTitle(e.target.value)} className={inputCls} required />
                    <input type="text" placeholder="Nama UMKM/Usaha" value={newJobBiz} onChange={(e) => setNewJobBiz(e.target.value)} className={inputCls} required />
                    <input type="text" placeholder="Gaji / Keterangan" value={newJobSalary} onChange={(e) => setNewJobSalary(e.target.value)} className={inputCls} />
                  </div>
                  <button type="submit" disabled={saving} className="px-5 py-2 bg-brand-red text-white text-sm font-bold rounded-lg hover:bg-red-700 disabled:opacity-60 transition-colors">
                    Tambah Lowongan
                  </button>
                </form>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="font-bold text-gray-800 dark:text-gray-300">Daftar Lowongan Kerja</h3>
                    {jobs.length === 0 ? (
                      <p className="text-sm text-gray-500">Belum ada lowongan.</p>
                    ) : (
                      <div className="divide-y divide-gray-200 dark:divide-zinc-700">
                        {jobs.map((j) => (
                          <div key={j.id} className="py-3 flex justify-between items-center">
                            <div>
                              <h4 className="font-bold text-gray-800 dark:text-gray-300">{j.title}</h4>
                              <p className="text-xs text-gray-500">{j.biz} - <span className="text-brand-red font-medium">{j.salary}</span></p>
                            </div>
                            <button onClick={() => handleDeleteJob(j.id)} disabled={saving} className="text-red-500 hover:text-red-700 p-1 disabled:opacity-60">
                              <Trash2 size={16} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    <h3 className="font-bold text-gray-800 dark:text-gray-300">Daftar Aksi Relawan Aktif (Sosio-Ekologis)</h3>
                    {volunteers.length === 0 ? (
                      <p className="text-sm text-gray-500">Belum ada aksi relawan.</p>
                    ) : (
                      <div className="divide-y divide-gray-200 dark:divide-zinc-700">
                        {volunteers.map((v) => (
                          <div key={v.id} className="py-3 flex justify-between items-center">
                            <div>
                              <h4 className="font-bold text-gray-800 dark:text-gray-300">{v.title}</h4>
                              <p className="text-xs text-gray-500">{v.date} | {v.loc}</p>
                            </div>
                            <button onClick={() => handleDeleteVolunteer(v.id)} disabled={saving} className="text-red-500 hover:text-red-700 p-1 disabled:opacity-60">
                              <Trash2 size={16} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Tab 3: Marhaen Academy */}
            {activeTab === 'academy' && (
              <div className="space-y-6">
                <h3 className="font-bold text-gray-800 dark:text-gray-300">Kurikulum & Modul Belajar</h3>
                <p className="text-sm text-gray-500">
                  Daftar modul berasal dari konten Marhaen Academy (Konten Landing Page → cms_genz_academy). Pertanyaan kuis dijaga oleh tim instruktur.
                </p>
                {courses.length === 0 ? (
                  <p className="text-sm text-gray-500">Belum ada modul.</p>
                ) : (
                  <div className="space-y-4">
                    {courses.map((m) => (
                      <div key={m.id} className="p-4 bg-gray-50 dark:bg-zinc-800 rounded-xl border dark:border-zinc-700 flex justify-between items-center">
                        <div>
                          <h4 className="font-bold text-gray-800 dark:text-gray-300">{m.title}</h4>
                          <p className="text-xs text-gray-500">Durasi: {m.duration} - Reward: {m.xp} XP</p>
                        </div>
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                          Active
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
