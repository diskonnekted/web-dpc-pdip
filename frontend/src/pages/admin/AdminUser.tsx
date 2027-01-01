import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, Edit2, Users, KeyRound, Loader2 } from 'lucide-react';
import ImageUpload from '../../components/ImageUpload';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api';
const DEFAULT_AVATAR = '/logopdip.png'; // logo partai sebagai avatar default

const ROLES = [
  { value: 'admin', label: 'Admin', desc: 'Akses penuh: konten, berita, struktur, user' },
  { value: 'pengurus', label: 'Pengurus', desc: 'Kelola konten & berita (tanpa manajemen user)' },
  { value: 'kader', label: 'Kader', desc: 'Akun keanggotaan (tanpa akses dasbor)' },
  { value: 'genz', label: 'Gen Z', desc: 'Akun komunitas mode GenZ' },
];

const roleBadgeCls: Record<string, string> = {
  admin: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  pengurus: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  kader: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  genz: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
};

interface UserRow {
  id: number;
  username: string;
  name: string;
  role: string;
  avatar: string | null;
  createdAt: string;
  updatedAt: string;
}

const AdminUser: React.FC = () => {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<UserRow | null>(null);
  const [form, setForm] = useState({ username: '', name: '', password: '', role: 'kader', avatar: '' });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [currentUsername, setCurrentUsername] = useState('');

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${localStorage.getItem('admin_token') || ''}`,
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/users`, { headers: authHeaders() });
      if (res.status === 401 || res.status === 403) {
        setMsg({ ok: false, text: 'Sesi habis atau bukan admin — login ulang sebagai admin.' });
        setUsers([]);
      } else {
        const data = await res.json();
        setUsers(Array.isArray(data) ? data : []);
        setMsg(null);
      }
    } catch {
      setMsg({ ok: false, text: 'Gagal memuat daftar user (backend tidak merespon).' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setCurrentUsername(localStorage.getItem('admin_username') || '');
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm({ username: '', name: '', password: '', role: 'kader', avatar: '' });
    setMsg(null);
    setModalOpen(true);
  };

  const openEdit = (u: UserRow) => {
    setEditing(u);
    setForm({ username: u.username, name: u.name, password: '', role: u.role, avatar: u.avatar || '' });
    setMsg(null);
    setModalOpen(true);
  };

  const save = async () => {
    setSaving(true);
    setMsg(null);
    try {
      if (editing) {
        const payload: any = { username: form.username, name: form.name, role: form.role, avatar: form.avatar };
        if (form.password) payload.password = form.password;
        const res = await fetch(`${API_URL}/users/${editing.id}`, {
          method: 'PUT',
          headers: authHeaders(),
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal menyimpan');
      } else {
        const res = await fetch(`${API_URL}/users`, {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify(form),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal membuat user');
      }
      setModalOpen(false);
      setMsg({ ok: true, text: editing ? 'Perubahan tersimpan.' : 'User baru berhasil dibuat.' });
      load();
    } catch (err: any) {
      setMsg({ ok: false, text: err.message || 'Terjadi kesalahan.' });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (u: UserRow) => {
    if (!confirm(`Hapus user "${u.username}" (${u.role})? Tindakan ini tidak bisa dibatalkan.`)) return;
    try {
      const res = await fetch(`${API_URL}/users/${u.id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus');
      setMsg({ ok: true, text: `User "${u.username}" dihapus.` });
      load();
    } catch (err: any) {
      setMsg({ ok: false, text: err.message || 'Gagal menghapus user.' });
    }
  };

  // admin boleh mengedit semua user (backend melindungi admin terakhir dari penghapusan)

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <Users size={24} /> Manajemen User
          </h2>
          <p className="text-gray-500 text-sm mt-1">
            Kelola akun dengan role: admin, pengurus, kader, dan genz.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="bg-brand-red hover:bg-red-700 text-white font-bold px-4 py-2.5 rounded-lg flex items-center gap-2 transition-colors"
        >
          <Plus size={18} /> Tambah User
        </button>
      </div>

      {msg && !modalOpen && (
        <div className={`mb-4 p-3 rounded-lg text-sm font-medium ${msg.ok ? 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300' : 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300'}`}>
          {msg.text}
        </div>
      )}

      <div className="bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 overflow-hidden">
        {loading ? (
          <div className="p-8 flex items-center gap-3 text-gray-500">
            <Loader2 className="animate-spin" size={20} /> Memuat daftar user...
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-zinc-900 text-gray-500 dark:text-gray-400 uppercase text-xs">
              <tr>
                <th className="text-left px-6 py-3">Avatar</th>
                <th className="text-left px-6 py-3">Username</th>
                <th className="text-left px-6 py-3">Nama</th>
                <th className="text-left px-6 py-3">Role</th>
                <th className="text-left px-6 py-3">Dibuat</th>
                <th className="text-right px-6 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-zinc-700">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-zinc-700/50">
                  <td className="px-6 py-3">
                    <img
                      src={u.avatar || DEFAULT_AVATAR}
                      alt={`Avatar ${u.username}`}
                      className="w-10 h-10 rounded-full object-cover border border-gray-200 dark:border-zinc-600"
                      onError={(e) => { (e.target as HTMLImageElement).src = DEFAULT_AVATAR; }}
                    />
                  </td>
                  <td className="px-6 py-3 font-bold text-gray-800 dark:text-white">
                    {u.username}
                    {u.username === currentUsername && (
                      <span className="ml-2 text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">Anda</span>
                    )}
                  </td>
                  <td className="px-6 py-3 text-gray-600 dark:text-gray-300">{u.name || '—'}</td>
                  <td className="px-6 py-3">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${roleBadgeCls[u.role] || 'bg-gray-100 text-gray-600'}`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-gray-500 text-xs">
                    {new Date(u.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </td>
                  <td className="px-6 py-3 text-right">
                    <button
                      onClick={() => openEdit(u)}
                      className="text-blue-600 hover:text-blue-800 dark:text-blue-400 p-1.5 mr-1"
                      title="Edit / reset password"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => remove(u)}
                      disabled={u.username === currentUsername}
                      className="text-red-600 hover:text-red-800 dark:text-red-400 p-1.5 disabled:opacity-30 disabled:cursor-not-allowed"
                      title={u.username === currentUsername ? 'Tidak bisa menghapus akun sendiri' : 'Hapus user'}
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-400">
                    Belum ada user — klik "Tambah User".
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      <div className="mt-6 bg-gray-50 dark:bg-zinc-900 rounded-xl border border-gray-100 dark:border-zinc-700 p-5">
        <h3 className="font-bold text-gray-700 dark:text-gray-200 text-sm mb-3">Keterangan Role</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {ROLES.map((r) => (
            <div key={r.value} className="flex items-start gap-3">
              <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${roleBadgeCls[r.value]}`}>{r.label}</span>
              <span className="text-xs text-gray-500 dark:text-gray-400">{r.desc}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Modal Tambah/Edit */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-zinc-800 rounded-xl shadow-xl w-full max-w-md p-6">
            <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-5">
              {editing ? `Edit User: ${editing.username}` : 'Tambah User Baru'}
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1 uppercase">Foto Profil</label>
                <ImageUpload
                  value={form.avatar}
                  onChange={(url) => setForm({ ...form, avatar: url })}
                  previewClass="h-40"
                />
                <p className="text-xs text-gray-400 mt-1">Jika kosong, otomatis memakai logo partai.</p>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1 uppercase">Username</label>
                <input
                  type="text"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  className="w-full border border-gray-300 dark:border-zinc-600 rounded-lg p-2.5 text-sm bg-gray-50 dark:bg-zinc-900"
                  placeholder="mis. pengurus01"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1 uppercase">Nama Lengkap</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full border border-gray-300 dark:border-zinc-600 rounded-lg p-2.5 text-sm bg-gray-50 dark:bg-zinc-900"
                  placeholder="mis. Budi Santoso"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1 uppercase">
                  {editing ? 'Password Baru (kosongkan jika tidak diubah)' : 'Password'}
                </label>
                <div className="relative">
                  <KeyRound size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full border border-gray-300 dark:border-zinc-600 rounded-lg p-2.5 pl-9 text-sm bg-gray-50 dark:bg-zinc-900"
                    placeholder={editing ? 'Biarkan kosong untuk tetap' : 'Minimal 6 karakter'}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1 uppercase">Role</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full border border-gray-300 dark:border-zinc-600 rounded-lg p-2.5 text-sm bg-gray-50 dark:bg-zinc-900"
                >
                  {ROLES.map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
                <p className="text-xs text-gray-400 mt-1">
                  {ROLES.find((r) => r.value === form.role)?.desc}
                </p>
              </div>
            </div>

            {msg && modalOpen && !msg.ok && (
              <div className="mt-4 p-3 rounded-lg text-sm bg-red-50 text-red-700">{msg.text}</div>
            )}

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => { setModalOpen(false); setMsg(null); }}
                className="px-4 py-2 text-sm border border-gray-300 dark:border-zinc-600 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-700"
              >
                Batal
              </button>
              <button
                onClick={save}
                disabled={saving || !form.username || (!editing && !form.password)}
                className="px-4 py-2 text-sm bg-brand-red text-white rounded-lg font-bold hover:bg-red-700 disabled:opacity-40 flex items-center gap-2"
              >
                {saving && <Loader2 size={14} className="animate-spin" />}
                {editing ? 'Simpan Perubahan' : 'Buat User'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUser;
