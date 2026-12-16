import { useState, useEffect } from 'react';
import { Save, Loader2, AlertTriangle, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import ImageUpload from '../../components/ImageUpload';
import { saveContentSection } from '../../content/useContent';
import { DEFAULT_CONTENT } from '../../content/defaultContent';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface ProfilContent {
  bannerImage: string;
  bannerTitleTentang: string;
  bannerTitleAdart: string;
  bannerSubtitleTentang: string;
  bannerSubtitleAdart: string;
  sejarahTitle1: string;
  sejarahTitle2: string;
  sejarahP1: string;
  sejarahP2: string;
  sejarahImage: string;
  stat1Value: string;
  stat1Label: string;
  stat2Value: string;
  stat2Label: string;
  visiText: string;
  misiList: string[];
  adartQuote: string;
  adartLabel: string;
  adartSectionTitle: string;
  fungsiList: { title: string; text: string }[];
  adartDocUrl: string;
  adartDocLabel: string;
}

const emptyProfil: ProfilContent = {
  bannerImage: '',
  bannerTitleTentang: '',
  bannerTitleAdart: '',
  bannerSubtitleTentang: '',
  bannerSubtitleAdart: '',
  sejarahTitle1: '',
  sejarahTitle2: '',
  sejarahP1: '',
  sejarahP2: '',
  sejarahImage: '',
  stat1Value: '',
  stat1Label: '',
  stat2Value: '',
  stat2Label: '',
  visiText: '',
  misiList: [],
  adartQuote: '',
  adartLabel: '',
  adartSectionTitle: '',
  fungsiList: [],
  adartDocUrl: '',
  adartDocLabel: '',
};

const inputCls =
  'w-full bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-lg px-4 py-2.5 text-sm text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-red/50';

const labelCls = 'block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2';

const AdminProfil = () => {
  const [pf, setPf] = useState<ProfilContent>(emptyProfil);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    try {
      const res = await fetch(`${API_URL}/settings`);
      if (!res.ok) throw new Error('Gagal memuat konten profil.');
      const data = await res.json();
      let stored: ProfilContent | null = null;
      try {
        const raw = typeof data.cms_profil === 'string' ? JSON.parse(data.cms_profil) : data.cms_profil;
        stored = raw ?? null;
      } catch {
        stored = null;
      }
      // isi dengan nilai tersimpan, sisanya dari default CMS
      const def = DEFAULT_CONTENT.cms_profil as unknown as ProfilContent;
      setPf({ ...emptyProfil, ...def, ...(stored ?? {}) });
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat konten profil.');
    } finally {
      setLoading(false);
    }
  };

  const set = (key: keyof ProfilContent, value: string) => setPf((p) => ({ ...p, [key]: value }));

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      // field kosong tidak ikut disimpan — biarkan nilai default CMS yang tampil
      const payload = Object.fromEntries(
        Object.entries(pf).filter(([, v]) => {
          if (typeof v === 'string') return v.trim() !== '';
          if (Array.isArray(v)) return v.length > 0;
          return true;
        })
      );
      await saveContentSection('cms_profil', payload, localStorage.getItem('admin_token') || '');
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) {
      setError(
        e instanceof Error
          ? 'Gagal menyimpan: ' + e.message
          : 'Gagal menyimpan konten profil.'
      );
    } finally {
      setSaving(false);
    }
  };

  const addMisi = () => setPf((p) => ({ ...p, misiList: [...p.misiList, ''] }));
  const setMisi = (i: number, v: string) =>
    setPf((p) => ({ ...p, misiList: p.misiList.map((m, j) => (j === i ? v : m)) }));
  const removeMisi = (i: number) => setPf((p) => ({ ...p, misiList: p.misiList.filter((_, j) => j !== i) }));

  const addFungsi = () => setPf((p) => ({ ...p, fungsiList: [...p.fungsiList, { title: '', text: '' }] }));
  const setFungsi = (i: number, field: 'title' | 'text', v: string) =>
    setPf((p) => ({ ...p, fungsiList: p.fungsiList.map((f, j) => (j === i ? { ...f, [field]: v } : f)) }));
  const removeFungsi = (i: number) => setPf((p) => ({ ...p, fungsiList: p.fungsiList.filter((_, j) => j !== i) }));

  if (loading) {
    return (
      <div className="p-8 text-center text-gray-500 flex items-center justify-center gap-2">
        <Loader2 size={18} className="animate-spin" /> Memuat konten profil…
      </div>
    );
  }

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-200">Konten Halaman Profil</h1>
          <p className="text-sm text-gray-500 mt-1">Atur banner, foto, sejarah, statistik, visi & misi, dan kutipan AD/ART halaman /profil.</p>
        </div>
        <div className="flex items-center gap-3">
          {saved && !saving && (
            <span className="flex items-center gap-1.5 text-xs text-green-600 font-semibold">
              <CheckCircle2 size={14} /> Tersimpan
            </span>
          )}
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 bg-brand-red text-white font-bold rounded-lg hover:bg-red-700 disabled:opacity-60 transition text-sm"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            {saving ? 'Menyimpan…' : 'Simpan Perubahan'}
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-lg px-3 py-2">
          <AlertTriangle size={14} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Banner */}
      <section className="bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 p-6 space-y-5">
        <h2 className="font-bold text-gray-800 dark:text-white">Banner Halaman</h2>
        <div>
          <label className={labelCls}>Foto Banner</label>
          <ImageUpload value={pf.bannerImage} onChange={(url) => set('bannerImage', url)} previewClass="w-full h-40 object-cover rounded-lg" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className={labelCls}>Judul Tab "Tentang"</label>
            <input className={inputCls} value={pf.bannerTitleTentang} onChange={(e) => set('bannerTitleTentang', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Judul Tab "AD/ART"</label>
            <input className={inputCls} value={pf.bannerTitleAdart} onChange={(e) => set('bannerTitleAdart', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Subjudul Tab "Tentang"</label>
            <textarea className={inputCls} rows={2} value={pf.bannerSubtitleTentang} onChange={(e) => set('bannerSubtitleTentang', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Subjudul Tab "AD/ART"</label>
            <textarea className={inputCls} rows={2} value={pf.bannerSubtitleAdart} onChange={(e) => set('bannerSubtitleAdart', e.target.value)} />
          </div>
        </div>
      </section>

      {/* Sejarah */}
      <section className="bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 p-6 space-y-5">
        <h2 className="font-bold text-gray-800 dark:text-white">Bagian Sejarah & Statistik</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className={labelCls}>Judul (baris 1)</label>
            <input className={inputCls} value={pf.sejarahTitle1} onChange={(e) => set('sejarahTitle1', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Judul (baris 2, merah)</label>
            <input className={inputCls} value={pf.sejarahTitle2} onChange={(e) => set('sejarahTitle2', e.target.value)} />
          </div>
        </div>
        <div>
          <label className={labelCls}>Paragraf 1</label>
          <textarea className={inputCls} rows={3} value={pf.sejarahP1} onChange={(e) => set('sejarahP1', e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Paragraf 2</label>
          <textarea className={inputCls} rows={3} value={pf.sejarahP2} onChange={(e) => set('sejarahP2', e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Foto Sejarah</label>
          <ImageUpload value={pf.sejarahImage} onChange={(url) => set('sejarahImage', url)} previewClass="w-full h-40 object-cover rounded-lg" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          <div>
            <label className={labelCls}>Statistik 1 — Angka</label>
            <input className={inputCls} value={pf.stat1Value} onChange={(e) => set('stat1Value', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Statistik 1 — Keterangan</label>
            <input className={inputCls} value={pf.stat1Label} onChange={(e) => set('stat1Label', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Statistik 2 — Angka</label>
            <input className={inputCls} value={pf.stat2Value} onChange={(e) => set('stat2Value', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Statistik 2 — Keterangan</label>
            <input className={inputCls} value={pf.stat2Label} onChange={(e) => set('stat2Label', e.target.value)} />
          </div>
        </div>
      </section>

      {/* Visi Misi */}
      <section className="bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 p-6 space-y-5">
        <h2 className="font-bold text-gray-800 dark:text-white">Visi & Misi</h2>
        <div>
          <label className={labelCls}>Teks Visi</label>
          <textarea className={inputCls} rows={3} value={pf.visiText} onChange={(e) => set('visiText', e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Daftar Misi</label>
          <div className="space-y-3">
            {pf.misiList.map((m, i) => (
              <div key={i} className="flex gap-2">
                <span className="w-8 h-8 shrink-0 rounded-full bg-brand-red text-white text-xs font-bold flex items-center justify-center mt-1">{i + 1}</span>
                <textarea className={inputCls} rows={2} value={m} onChange={(e) => setMisi(i, e.target.value)} />
                <button onClick={() => removeMisi(i)} className="p-2 text-red-500 hover:text-red-700 shrink-0 mt-1" title="Hapus misi">
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
          <button onClick={addMisi} className="mt-3 flex items-center gap-1.5 text-xs font-bold text-brand-red hover:text-red-700">
            <Plus size={14} /> Tambah Misi
          </button>
        </div>
      </section>

      {/* AD/ART */}
      <section className="bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 p-6 space-y-5">
        <h2 className="font-bold text-gray-800 dark:text-white">Tab AD / ART</h2>
        <div>
          <label className={labelCls}>Teks Kutipan</label>
          <textarea className={inputCls} rows={3} value={pf.adartQuote} onChange={(e) => set('adartQuote', e.target.value)} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className={labelCls}>Label Kecil (di atas judul)</label>
            <input className={inputCls} value={pf.adartLabel} onChange={(e) => set('adartLabel', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Judul Section</label>
            <input className={inputCls} value={pf.adartSectionTitle} onChange={(e) => set('adartSectionTitle', e.target.value)} />
          </div>
        </div>
        <div>
          <label className={labelCls}>Kartu "Fungsi Utama"</label>
          <div className="space-y-4">
            {pf.fungsiList.map((f, i) => (
              <div key={i} className="p-4 bg-gray-50 dark:bg-zinc-900/40 rounded-lg border border-gray-100 dark:border-zinc-700 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-500">Kartu {i + 1}</span>
                  <button onClick={() => removeFungsi(i)} className="text-red-500 hover:text-red-700" title="Hapus kartu">
                    <Trash2 size={15} />
                  </button>
                </div>
                <input className={inputCls} placeholder="Judul kartu" value={f.title} onChange={(e) => setFungsi(i, 'title', e.target.value)} />
                <textarea className={inputCls} rows={2} placeholder="Isi kartu" value={f.text} onChange={(e) => setFungsi(i, 'text', e.target.value)} />
              </div>
            ))}
          </div>
          <button onClick={addFungsi} className="mt-3 flex items-center gap-1.5 text-xs font-bold text-brand-red hover:text-red-700">
            <Plus size={14} /> Tambah Kartu
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className={labelCls}>URL Dokumen AD/ART (PDF, opsional)</label>
            <input className={inputCls} placeholder="https://... / link Google Drive" value={pf.adartDocUrl} onChange={(e) => set('adartDocUrl', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Teks Tombol Unduh</label>
            <input className={inputCls} value={pf.adartDocLabel} onChange={(e) => set('adartDocLabel', e.target.value)} />
          </div>
        </div>
        <p className="text-xs text-gray-500">Tombol unduh hanya tampil di halaman /profil jika URL dokumen diisi.</p>
      </section>

      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 bg-brand-red text-white font-bold rounded-lg hover:bg-red-700 disabled:opacity-60 transition text-sm"
        >
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          {saving ? 'Menyimpan…' : 'Simpan Perubahan'}
        </button>
      </div>
    </div>
  );
};

export default AdminProfil;
