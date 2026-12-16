import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit2, Star } from 'lucide-react';
import ImageUpload from '../../components/ImageUpload';

interface Structure {
  id?: number;
  name: string;
  position: string;
  imageUrl: string | null;
  order: number;
  quote?: string | null;
  termLabel?: string | null;
  isCore?: boolean;
}

const EMPTY_FORM: Partial<Structure> = { name: '', position: '', imageUrl: '', order: 0, quote: '', termLabel: '', isCore: false };

const AdminStruktur = () => {
  const [structures, setStructures] = useState<Structure[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState<Partial<Structure>>(EMPTY_FORM);

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${localStorage.getItem('admin_token') || ''}`,
  });

  const fetchStructures = async () => {
    try {
      const res = await fetch((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/structures');
      const data = await res.json();
      setStructures(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStructures();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const method = formData.id ? 'PUT' : 'POST';
      const base = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const url = formData.id ? `${base}/api/structures/${formData.id}` : `${base}/api/structures`;

      const res = await fetch(url, {
        method,
        headers: authHeaders(),
        body: JSON.stringify(formData)
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Gagal menyimpan (${res.status})`);
      }

      setIsEditing(false);
      setFormData(EMPTY_FORM);
      fetchStructures();
    } catch (err: any) {
      setError(err.message || 'Gagal menyimpan data');
      console.error(err);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Yakin ingin menghapus pengurus ini?')) return;
    setError('');
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/structures/${id}`, {
        method: 'DELETE',
        headers: authHeaders()
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Gagal menghapus (${res.status})`);
      }
      fetchStructures();
    } catch (err: any) {
      setError(err.message || 'Gagal menghapus data');
      console.error(err);
    }
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Struktur Organisasi</h2>
          <p className="text-gray-500 text-sm mt-1">Kelola jajaran pengurus DPC PDI Perjuangan Banjarnegara. Tandai <span className="font-semibold text-brand-red">Pengurus Inti DPC</span> untuk menampilkan besar di halaman Profil (Struktur Kepemimpinan).</p>
        </div>
        <button
          onClick={() => { setIsEditing(true); setError(''); setFormData(EMPTY_FORM); }}
          className="flex items-center space-x-2 bg-brand-red text-white px-4 py-2 rounded-lg hover:bg-red-700 transition"
        >
          <Plus size={18} />
          <span>Tambah Pengurus</span>
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
      )}

      {isEditing && (
        <div className="bg-white dark:bg-zinc-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 mb-8">
          <h3 className="text-lg font-bold mb-4">{formData.id ? 'Edit Pengurus' : 'Tambah Pengurus Baru'}</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Nama Lengkap</label>
                <input required type="text" value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full border rounded p-2 dark:bg-zinc-900 dark:border-zinc-700" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Jabatan</label>
                <input required type="text" placeholder="cth: Ketua DPC, Sekretaris DPC, Bendahara DPC" value={formData.position || ''} onChange={e => setFormData({...formData, position: e.target.value})} className="w-full border rounded p-2 dark:bg-zinc-900 dark:border-zinc-700" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Foto Pengurus (opsional)</label>
                <ImageUpload
                  value={formData.imageUrl || ''}
                  onChange={(url) => setFormData({ ...formData, imageUrl: url })}
                  previewClass="h-40"
                />
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Urutan Tampil (Angka)</label>
                  <input required type="number" value={formData.order || 0} onChange={e => setFormData({...formData, order: Number(e.target.value)})} className="w-full border rounded p-2 dark:bg-zinc-900 dark:border-zinc-700" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Label Masa Bakti (opsional)</label>
                  <input type="text" placeholder="cth: Masa Bakti 2025 - 2030" value={formData.termLabel || ''} onChange={e => setFormData({...formData, termLabel: e.target.value})} className="w-full border rounded p-2 dark:bg-zinc-900 dark:border-zinc-700" />
                </div>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-1">Kutipan / Sambutan (opsional — tampil di kartu Pengurus Inti)</label>
                <textarea rows={3} placeholder="Kata-kata semangat atau sambutan singkat pengurus..." value={formData.quote || ''} onChange={e => setFormData({...formData, quote: e.target.value})} className="w-full border rounded p-2 dark:bg-zinc-900 dark:border-zinc-700" />
              </div>
              <div className="md:col-span-2">
                <label className="flex items-center space-x-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={!!formData.isCore}
                    onChange={e => setFormData({...formData, isCore: e.target.checked})}
                    className="w-4 h-4 accent-red-600"
                  />
                  <span className="text-sm font-medium flex items-center gap-1.5">
                    <Star size={14} className="text-yellow-500 fill-yellow-500" />
                    Pengurus Inti DPC (tampil besar di bagian Struktur Kepemimpinan)
                  </span>
                </label>
              </div>
            </div>
            <div className="flex justify-end space-x-3 pt-4">
              <button type="button" onClick={() => setIsEditing(false)} className="px-4 py-2 text-gray-500 hover:bg-gray-100 rounded">Batal</button>
              <button type="submit" className="px-4 py-2 bg-brand-red text-white rounded hover:bg-red-700">Simpan</button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full text-center py-8">Memuat data...</div>
        ) : structures.map((item) => (
          <div key={item.id} className="bg-white dark:bg-zinc-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 flex items-center space-x-4">
            <div className="w-16 h-16 rounded-full bg-gray-200 overflow-hidden flex-shrink-0">
              {item.imageUrl ? <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-red-100 flex items-center justify-center text-red-500 font-bold text-xl">{item.name.charAt(0)}</div>}
            </div>
            <div className="flex-grow">
              <h4 className="font-bold text-gray-800 dark:text-white flex items-center gap-1.5">
                {item.name}
                {item.isCore && <span title="Pengurus Inti DPC"><Star size={13} className="text-yellow-500 fill-yellow-500" /></span>}
              </h4>
              <p className="text-sm text-brand-red font-medium">{item.position}</p>
              <p className="text-xs text-gray-400 mt-1">
                Urutan: {item.order}{item.isCore ? ' • Inti DPC' : ''}{item.termLabel ? ` • ${item.termLabel}` : ''}
              </p>
            </div>
            <div className="flex flex-col space-y-2">
              <button onClick={() => { setError(''); setFormData({ ...EMPTY_FORM, ...item, isCore: !!item.isCore }); setIsEditing(true); }} className="p-1.5 bg-gray-100 text-gray-600 hover:bg-gray-200 rounded"><Edit2 size={14}/></button>
              <button onClick={() => handleDelete(item.id!)} className="p-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded"><Trash2 size={14}/></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminStruktur;
