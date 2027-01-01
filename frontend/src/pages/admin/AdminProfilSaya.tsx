import { useEffect, useState } from 'react';
import { Save, User as UserIcon, ShieldCheck, KeyRound } from 'lucide-react';

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api';

interface Profile {
  id: number;
  username: string;
  name: string;
  role: string;
  avatar?: string | null;
  createdAt?: string;
}

const ROLE_LABEL: Record<string, string> = {
  admin: 'Administrator',
  pengurus: 'Pengurus',
  kader: 'Kader',
  genz: 'Gen Z',
};

export default function AdminProfilSaya() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  const token = localStorage.getItem('admin_token');

  useEffect(() => {
    fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('Gagal memuat profil'))))
      .then((data: Profile) => {
        setProfile(data);
        setName(data.name || '');
        setAvatar(data.avatar || '');
      })
      .catch(() => setMessage('Gagal memuat profil. Coba muat ulang halaman.'))
      .finally(() => setLoading(false));
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');

    if (password && password.length < 8) {
      setMessage('Password minimal 8 karakter.');
      return;
    }
    if (password && password !== confirm) {
      setMessage('Konfirmasi password tidak cocok.');
      return;
    }

    setSaving(true);
    try {
      const body: Record<string, string> = { name, avatar };
      if (password) body.password = password;

      const res = await fetch(`${API_BASE}/auth/me`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || 'Gagal menyimpan perubahan.');
        return;
      }
      setProfile(data);
      setName(data.name || '');
      setAvatar(data.avatar || '');
      localStorage.setItem('admin_name', data.name || '');
      if (data.avatar !== undefined) localStorage.setItem('admin_avatar', data.avatar || '');
      setPassword('');
      setConfirm('');
      setMessage('Profil berhasil diperbarui.');
    } catch {
      setMessage('Terjadi kesalahan pada server.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100 flex items-center space-x-2">
          <UserIcon size={28} className="text-brand-red" />
          <span>Profil Saya</span>
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Lihat dan perbarui data akun Anda di dasbor admin.
        </p>
      </div>

      {loading ? (
        <div className="bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 p-8 max-w-3xl">
          <p className="text-gray-500">Memuat data...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-5xl">
          <div className="bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 p-6 h-fit">
            <div className="flex flex-col items-center text-center">
              <img
                src={avatar || profile?.avatar || '/logopdip.png'}
                alt={`Avatar ${name}`}
                className="w-24 h-24 rounded-full object-cover border-2 border-brand-red/30 bg-white"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/logopdip.png';
                }}
              />
              <h2 className="mt-4 text-lg font-bold text-gray-800 dark:text-gray-100">
                {profile?.name || '-'}
              </h2>
              <p className="text-sm text-gray-500">@{profile?.username}</p>
              <span className="mt-2 inline-flex items-center space-x-1 text-xs bg-brand-red/10 text-brand-red px-3 py-1 rounded-full font-bold uppercase tracking-wide">
                <ShieldCheck size={13} />
                <span>{ROLE_LABEL[profile?.role || ''] || profile?.role || '-'}</span>
              </span>
              {profile?.createdAt && (
                <p className="mt-3 text-xs text-gray-400">
                  Akun dibuat {new Date(profile.createdAt).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </p>
              )}
            </div>
          </div>

          <div className="lg:col-span-2 bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Nama Lengkap</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full border border-gray-300 rounded p-3 bg-gray-50 dark:bg-zinc-900 dark:border-zinc-700 focus:border-brand-red focus:ring-0"
                  placeholder="Nama Anda"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">URL Foto Profil</label>
                <input
                  type="text"
                  value={avatar}
                  onChange={(e) => setAvatar(e.target.value)}
                  className="w-full border border-gray-300 rounded p-3 bg-gray-50 dark:bg-zinc-900 dark:border-zinc-700 focus:border-brand-red focus:ring-0"
                  placeholder="https://... atau /uploads/..."
                />
                <p className="text-xs text-gray-400 mt-1">
                  Kosongkan untuk memakai logo default.
                </p>
              </div>

              <div className="border-t border-gray-100 dark:border-zinc-700 pt-6">
                <p className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3 flex items-center space-x-2">
                  <KeyRound size={16} className="text-brand-red" />
                  <span>Ganti Password (opsional)</span>
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Password Baru</label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full border border-gray-300 rounded p-3 bg-gray-50 dark:bg-zinc-900 dark:border-zinc-700 focus:border-brand-red focus:ring-0"
                      placeholder="Minimal 8 karakter"
                      autoComplete="new-password"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Konfirmasi Password</label>
                    <input
                      type="password"
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      className="w-full border border-gray-300 rounded p-3 bg-gray-50 dark:bg-zinc-900 dark:border-zinc-700 focus:border-brand-red focus:ring-0"
                      placeholder="Ulangi password baru"
                      autoComplete="new-password"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center gap-4">
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-brand-red text-white hover:bg-red-700 px-6 py-3 rounded-lg font-bold flex items-center space-x-2 transition-colors disabled:opacity-50"
                >
                  <Save size={18} />
                  <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
                </button>
                {message && (
                  <span className={message.includes('berhasil') ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                    {message}
                  </span>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
