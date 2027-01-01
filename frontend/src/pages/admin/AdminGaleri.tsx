import { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, X, Loader2, Images, AlertTriangle } from 'lucide-react';
import ImageUpload from '../../components/ImageUpload';

interface GalleryPhoto {
  id?: number;
  url: string;
  caption?: string | null;
}

interface Gallery {
  id: number;
  title: string;
  cover: string;
  isActive: boolean;
  order: number;
  photos: GalleryPhoto[];
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const emptyForm = { title: '', cover: '', isActive: true, photos: [] as GalleryPhoto[] };

const AdminGaleri = () => {
  const [galleries, setGalleries] = useState<Gallery[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const authHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem('admin_token') || ''}`,
    'Content-Type': 'application/json',
  });

  const loadGalleries = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/galleries`);
      const data = await res.json();
      setGalleries(Array.isArray(data) ? data : []);
    } catch {
      setError('Gagal memuat galeri.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGalleries();
  }, [loadGalleries]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (g: Gallery) => {
    setEditingId(g.id);
    setForm({
      title: g.title,
      cover: g.cover,
      isActive: g.isActive,
      photos: (g.photos || []).map((p) => ({ url: p.url, caption: p.caption || '' })),
    });
    setError('');
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.title.trim() || !form.cover) {
      setError('Judul dan cover wajib diisi.');
      return;
    }
    if (form.photos.some((p) => !p.url)) {
      setError('Ada foto yang masih kosong. Hapus barisnya atau lengkapi fotonya.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const res = await fetch(
        editingId ? `${API_URL}/api/galleries/${editingId}` : `${API_URL}/api/galleries`,
        {
          method: editingId ? 'PUT' : 'POST',
          headers: authHeaders(),
          body: JSON.stringify(form),
        }
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Gagal menyimpan galeri.');
      }
      setModalOpen(false);
      loadGalleries();
    } catch (err: any) {
      setError(err.message || 'Gagal menyimpan galeri.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await fetch(`${API_URL}/api/galleries/${id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (!res.ok && res.status !== 204) throw new Error('Gagal menghapus galeri.');
      setConfirmDeleteId(null);
      loadGalleries();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const addPhotoRow = () => {
    setForm((f) => ({ ...f, photos: [...f.photos, { url: '', caption: '' }] }));
  };

  const updatePhotoRow = (i: number, patch: Partial<GalleryPhoto>) => {
    setForm((f) => ({
      ...f,
      photos: f.photos.map((p, idx) => (idx === i ? { ...p, ...patch } : p)),
    }));
  };

  const removePhotoRow = (i: number) => {
    setForm((f) => ({ ...f, photos: f.photos.filter((_, idx) => idx !== i) }));
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">Galeri Foto</h1>
          <p className="text-zinc-400 text-sm mt-1">
            Kelola galeri foto kegiatan. Setiap galeri punya judul, cover, dan koleksi foto dengan caption.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 bg-brand-red hover:bg-red-700 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors"
        >
          <Plus size={18} /> Tambah Galeri
        </button>
      </div>

      {error && !modalOpen && (
        <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-lg text-sm">
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 size={32} className="animate-spin text-zinc-500" />
        </div>
      ) : galleries.length === 0 ? (
        <div className="text-center py-16 border border-dashed border-zinc-700 rounded-xl">
          <Images size={40} className="mx-auto text-zinc-600 mb-3" />
          <p className="text-zinc-400">Belum ada galeri. Klik "Tambah Galeri" untuk membuat galeri pertama.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {galleries.map((g) => (
            <div
              key={g.id}
              className="bg-zinc-800 border border-zinc-700 rounded-xl overflow-hidden group"
            >
              <div className="relative h-44 bg-zinc-900">
                <img
                  src={g.cover}
                  alt={g.title}
                  className="w-full h-full object-cover"
                  onError={(e) => ((e.target as HTMLImageElement).src = '/logopdip.png')}
                />
                <span className="absolute top-2 left-2 bg-black/70 text-white text-xs font-semibold px-2 py-1 rounded-md">
                  {g.photos?.length || 0} foto
                </span>
                {!g.isActive && (
                  <span className="absolute top-2 right-2 bg-yellow-500/90 text-black text-xs font-bold px-2 py-1 rounded-md">
                    Nonaktif
                  </span>
                )}
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-white truncate" title={g.title}>
                  {g.title}
                </h3>
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={() => openEdit(g)}
                    className="flex-1 flex items-center justify-center gap-1.5 bg-zinc-700 hover:bg-zinc-600 text-white text-sm py-2 rounded-lg transition-colors"
                  >
                    <Pencil size={15} /> Edit
                  </button>
                  <button
                    onClick={() => setConfirmDeleteId(g.id)}
                    className="flex items-center justify-center gap-1.5 bg-red-600/90 hover:bg-red-600 text-white text-sm px-3 py-2 rounded-lg transition-colors"
                    title="Hapus galeri"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Tambah/Edit */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setModalOpen(false)}>
          <div
            className="bg-zinc-800 border border-zinc-700 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold text-white">
                {editingId ? 'Edit Galeri' : 'Tambah Galeri'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-zinc-400 hover:text-white">
                <X size={20} />
              </button>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-3 py-2 rounded-lg text-sm">
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">Judul Galeri *</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="cth: Rakernas DPC Banjarnegara 2026"
                className="w-full bg-zinc-900 border border-zinc-600 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-red"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">Cover Galeri *</label>
              <ImageUpload
                value={form.cover}
                onChange={(url) => setForm({ ...form, cover: url })}
                previewClass="h-44"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                id="isActive"
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="w-4 h-4 accent-brand-red"
              />
              <label htmlFor="isActive" className="text-sm text-zinc-300">
                Tampilkan di halaman publik
              </label>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-sm font-medium text-zinc-300">
                  Foto & Caption ({form.photos.length})
                </label>
                <button
                  onClick={addPhotoRow}
                  className="flex items-center gap-1 text-sm text-brand-red hover:text-red-500 font-semibold"
                >
                  <Plus size={15} /> Tambah Foto
                </button>
              </div>
              {form.photos.length === 0 ? (
                <p className="text-sm text-zinc-500 border border-dashed border-zinc-700 rounded-lg px-3 py-4 text-center">
                  Belum ada foto. Klik "Tambah Foto" untuk menambahkan foto beserta caption-nya.
                </p>
              ) : (
                <div className="space-y-3">
                  {form.photos.map((p, i) => (
                    <div key={i} className="bg-zinc-900 border border-zinc-700 rounded-lg p-3 space-y-2.5">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-semibold text-zinc-400">Foto {i + 1}</span>
                        <button
                          onClick={() => removePhotoRow(i)}
                          className="text-red-400 hover:text-red-300"
                          title="Hapus foto ini"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                        <ImageUpload
                          value={p.url}
                          onChange={(url) => updatePhotoRow(i, { url })}
                          previewClass="h-32"
                        />
                        <input
                          type="text"
                          value={p.caption || ''}
                          onChange={(e) => updatePhotoRow(i, { caption: e.target.value })}
                          placeholder="Caption foto (opsional)..."
                          className="w-full bg-zinc-800 border border-zinc-600 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-red"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-zinc-700">
              <button
                onClick={() => setModalOpen(false)}
                className="px-4 py-2.5 rounded-lg text-sm text-zinc-300 hover:bg-zinc-700 transition-colors"
              >
                Batal
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 bg-brand-red hover:bg-red-700 text-white px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors disabled:opacity-50"
              >
                {saving && <Loader2 size={16} className="animate-spin" />}
                {editingId ? 'Simpan Perubahan' : 'Simpan Galeri'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Konfirmasi Hapus */}
      {confirmDeleteId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="bg-zinc-800 border border-zinc-700 rounded-xl max-w-sm w-full p-6 text-center space-y-4">
            <AlertTriangle size={36} className="mx-auto text-red-400" />
            <p className="text-white font-semibold">Hapus galeri ini?</p>
            <p className="text-zinc-400 text-sm">
              Galeri beserta seluruh foto dan caption-nya akan dihapus permanen.
            </p>
            <div className="flex gap-2 justify-center">
              <button
                onClick={() => setConfirmDeleteId(null)}
                className="px-4 py-2 rounded-lg text-sm text-zinc-300 hover:bg-zinc-700 transition-colors"
              >
                Batal
              </button>
              <button
                onClick={() => handleDelete(confirmDeleteId)}
                className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminGaleri;
