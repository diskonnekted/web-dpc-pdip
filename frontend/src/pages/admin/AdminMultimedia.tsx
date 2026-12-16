import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Trash2, Edit2, Play, Camera, Video, Loader2, AlertCircle, Eye } from 'lucide-react';

interface Multimedia {
  id: number;
  platform: string;
  title: string;
  embedCode: string;
  order: number;
  isActive: boolean;
}

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api';

const authHeaders = () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${localStorage.getItem('admin_token') || ''}`,
});

/**
 * Konversi input user (URL biasa ATAU kode embed) menjadi HTML embed siap render.
 * - YouTube: link watch / shorts / youtu.be / embed → iframe youtube.com/embed/<id>
 * - Instagram: link /p/ /reel/ /tv/ → iframe instagram.com/.../embed
 * - TikTok: link .../video/<id> → iframe tiktok.com/embed/v2/<id>
 * - Jika user sudah paste kode <iframe>/<blockquote>, langsung dipakai apa adanya.
 */
const parseEmbedInput = (
  raw: string,
  platform: string
): { ok: true; html: string } | { ok: false; message: string } => {
  const input = raw.trim();
  if (!input) {
    return { ok: false, message: 'Kode embed atau URL video tidak boleh kosong.' };
  }

  // Kode embed sudah berupa HTML → pakai langsung
  if (/<(iframe|blockquote)\b/i.test(input)) {
    return { ok: true, html: input };
  }

  const iframeAttrs =
    platform === 'YOUTUBE'
      ? 'width="100%" height="100%" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen'
      : 'width="100%" height="100%" frameborder="0" scrolling="no" allow="encrypted-media; picture-in-picture" allowfullscreen';

  if (platform === 'YOUTUBE') {
    const m = input.match(/(?:youtube\.com\/(?:watch\?[^ ]*v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/);
    if (m) {
      return { ok: true, html: `<iframe src="https://www.youtube.com/embed/${m[1]}" title="YouTube video" ${iframeAttrs}></iframe>` };
    }
    return { ok: false, message: 'URL YouTube tidak dikenali. Gunakan link watch (?v=…), shorts, atau youtu.be/…' };
  }

  if (platform === 'INSTAGRAM') {
    const m = input.match(/instagram\.com\/(p|reel|reels|tv)\/([\w-]+)/);
    if (m) {
      const type = m[1].toLowerCase() === 'reels' ? 'reel' : m[1].toLowerCase();
      return { ok: true, html: `<iframe src="https://www.instagram.com/${type}/${m[2]}/embed" title="Instagram embed" ${iframeAttrs}></iframe>` };
    }
    return { ok: false, message: 'URL Instagram tidak dikenali. Gunakan link /p/, /reel/, atau /tv/.' };
  }

  if (platform === 'TIKTOK') {
    const m = input.match(/tiktok\.com\/[^ ]*\/video\/(\d+)/) || input.match(/tiktok\.com\/embed\/v2\/(\d+)/);
    if (m) {
      return { ok: true, html: `<iframe src="https://www.tiktok.com/embed/v2/${m[1]}" title="TikTok embed" ${iframeAttrs}></iframe>` };
    }
    return { ok: false, message: 'URL TikTok tidak dikenali. Gunakan link video (…/video/123456…).' };
  }

  return { ok: false, message: 'Input tidak dikenali. Paste URL video atau kode embed.' };
};

const AdminMultimedia = () => {
  const [items, setItems] = useState<Multimedia[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const emptyForm = { platform: 'YOUTUBE', title: '', embedCode: '', order: 0, isActive: true };
  const [formData, setFormData] = useState<Partial<Multimedia>>(emptyForm);
  const [showPreview, setShowPreview] = useState(true);

  const fetchItems = async () => {
    try {
      const res = await fetch(`${API_BASE}/multimedia`);
      if (!res.ok) throw new Error('Gagal memuat data');
      setItems(await res.json());
    } catch (error) {
      console.error(error);
      alert('Gagal memuat daftar multimedia. Pastikan server backend berjalan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  // Preview live di form
  const previewHtml = useMemo(() => {
    if (!formData.embedCode?.trim()) return '';
    const result = parseEmbedInput(formData.embedCode, formData.platform || 'YOUTUBE');
    return result.ok ? result.html : '';
  }, [formData.embedCode, formData.platform]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    // Parse & validasi input embed
    const parsed = parseEmbedInput(formData.embedCode || '', formData.platform || 'YOUTUBE');
    if (!parsed.ok) {
      setFormError(parsed.message);
      return;
    }

    setSaving(true);
    try {
      const isUpdate = Boolean(formData.id);
      const url = isUpdate ? `${API_BASE}/multimedia/${formData.id}` : `${API_BASE}/multimedia`;
      const res = await fetch(url, {
        method: isUpdate ? 'PUT' : 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          platform: formData.platform,
          title: formData.title,
          embedCode: parsed.html,
          order: formData.order || 0,
          isActive: formData.isActive !== false,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Server menolak permintaan (HTTP ${res.status})`);
      }

      setIsEditing(false);
      setFormData(emptyForm);
      fetchItems();
    } catch (error: any) {
      console.error(error);
      setFormError(error?.message || 'Gagal menyimpan. Periksa koneksi ke server backend.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Hapus konten multimedia ini?')) return;
    try {
      const res = await fetch(`${API_BASE}/multimedia/${id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error('Gagal menghapus');
      fetchItems();
    } catch (error) {
      console.error(error);
      alert('Gagal menghapus multimedia.');
    }
  };

  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case 'YOUTUBE': return <Video size={16} className="text-red-600" />;
      case 'INSTAGRAM': return <Camera size={16} className="text-pink-600" />;
      case 'TIKTOK': return <Play size={16} className="text-black dark:text-white" />;
      default: return <Video size={16} />;
    }
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Galeri Multimedia</h2>
          <p className="text-gray-500 text-sm mt-1">
            Kelola embed video YouTube, Instagram, dan TikTok. Cukup paste <b>URL video</b> atau kode embed.
          </p>
        </div>
        <button
          onClick={() => { setFormData(emptyForm); setFormError(''); setIsEditing(true); }}
          className="flex items-center space-x-2 bg-brand-red text-white px-4 py-2 rounded-lg hover:bg-red-700 transition"
        >
          <Plus size={18} />
          <span>Tambah Media</span>
        </button>
      </div>

      {isEditing && (
        <div className="bg-white dark:bg-zinc-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 mb-8">
          <h3 className="text-lg font-bold mb-4">{formData.id ? 'Edit Media' : 'Tambah Media Baru'}</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            {formError && (
              <div className="flex items-center gap-2 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800/50 rounded-lg px-4 py-3 text-sm">
                <AlertCircle size={16} className="shrink-0" />
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Platform</label>
                <select
                  value={formData.platform || 'YOUTUBE'}
                  onChange={e => setFormData({...formData, platform: e.target.value})}
                  className="w-full border rounded p-2 dark:bg-zinc-900 dark:border-zinc-700"
                >
                  <option value="YOUTUBE">YouTube</option>
                  <option value="INSTAGRAM">Instagram</option>
                  <option value="TIKTOK">TikTok</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Judul Video/Konten</label>
                <input
                  required
                  type="text"
                  value={formData.title || ''}
                  onChange={e => setFormData({...formData, title: e.target.value})}
                  className="w-full border rounded p-2 dark:bg-zinc-900 dark:border-zinc-700"
                  placeholder="Misal: Pidato Ketua Umum"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                URL Video / Kode Embed (iframe atau blockquote)
              </label>
              <textarea
                required
                rows={3}
                value={formData.embedCode || ''}
                onChange={e => setFormData({...formData, embedCode: e.target.value})}
                className="w-full border rounded p-2 dark:bg-zinc-900 dark:border-zinc-700 font-mono text-sm"
                placeholder={
                  formData.platform === 'YOUTUBE'
                    ? 'https://www.youtube.com/watch?v=xxxxx'
                    : formData.platform === 'INSTAGRAM'
                    ? 'https://www.instagram.com/reel/xxxxx/'
                    : 'https://www.tiktok.com/@user/video/123456789'
                }
              />
              <p className="text-xs text-gray-500 mt-1">
                Cukup paste <b>URL video</b> — sistem otomatis membuat embed. Kode embed HTML juga diterima.
              </p>
            </div>

            {/* Live preview */}
            {previewHtml && showPreview && (
              <div className="border border-gray-200 dark:border-zinc-700 rounded-lg overflow-hidden">
                <div className="flex items-center justify-between px-3 py-2 bg-gray-50 dark:bg-zinc-900 text-xs text-gray-500 font-medium">
                  <span className="flex items-center gap-1.5"><Eye size={13} /> Pratinjau Embed</span>
                  <button type="button" onClick={() => setShowPreview(false)} className="hover:text-gray-800 dark:hover:text-gray-200">Tutup</button>
                </div>
                <div className="h-[300px] bg-black flex items-center justify-center overflow-hidden" dangerouslySetInnerHTML={{ __html: previewHtml }} />
              </div>
            )}
            {!previewHtml && formData.embedCode?.trim() && (
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 text-xs">
                <AlertCircle size={13} /> Input belum dikenali sebagai URL/ kode embed yang valid — preview tidak tersedia.
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Urutan (Makin kecil makin awal)</label>
                <input
                  required
                  type="number"
                  value={formData.order || 0}
                  onChange={e => setFormData({...formData, order: Number(e.target.value)})}
                  className="w-full border rounded p-2 dark:bg-zinc-900 dark:border-zinc-700"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isActive !== false}
                    onChange={e => setFormData({...formData, isActive: e.target.checked})}
                    className="form-checkbox text-brand-red rounded border-gray-300"
                  />
                  <span className="text-sm font-medium">Tampilkan di Halaman Publik</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={() => { setIsEditing(false); setFormError(''); }}
                className="px-4 py-2 text-gray-500 hover:bg-gray-100 rounded"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-brand-red text-white rounded hover:bg-red-700 flex items-center gap-2 disabled:opacity-60"
              >
                {saving && <Loader2 size={16} className="animate-spin" />}
                {saving ? 'Menyimpan…' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 dark:bg-zinc-900/50 text-gray-500 text-xs uppercase tracking-wider">
              <th className="p-4 font-medium">Platform</th>
              <th className="p-4 font-medium">Judul Konten</th>
              <th className="p-4 font-medium text-center">Urutan</th>
              <th className="p-4 font-medium text-center">Status</th>
              <th className="p-4 font-medium text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-zinc-700">
            {loading ? (
              <tr><td colSpan={5} className="p-8 text-center text-gray-500">Memuat data...</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={5} className="p-8 text-center text-gray-500">Belum ada multimedia. Klik "Tambah Media" untuk memulai.</td></tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-zinc-700/50 transition-colors">
                  <td className="p-4">
                    <div className="flex items-center space-x-2 font-bold text-gray-700 dark:text-gray-300">
                      {getPlatformIcon(item.platform)}
                      <span>{item.platform}</span>
                    </div>
                  </td>
                  <td className="p-4 font-medium text-gray-800 dark:text-white">
                    {item.title}
                  </td>
                  <td className="p-4 text-center text-gray-500">{item.order}</td>
                  <td className="p-4 text-center">
                    {item.isActive ? (
                      <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold">Aktif</span>
                    ) : (
                      <span className="px-2 py-1 bg-gray-100 text-gray-500 rounded-full text-xs font-bold">Tersembunyi</span>
                    )}
                  </td>
                  <td className="p-4 text-right">
                    <button
                      onClick={() => { setFormData(item); setFormError(''); setShowPreview(true); setIsEditing(true); }}
                      className="p-2 bg-gray-100 text-gray-600 hover:bg-gray-200 rounded mr-2"
                      title="Edit"
                    >
                      <Edit2 size={16}/>
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="p-2 bg-red-50 text-red-600 hover:bg-red-100 rounded"
                      title="Hapus"
                    >
                      <Trash2 size={16}/>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminMultimedia;
