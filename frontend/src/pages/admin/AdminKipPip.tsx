import { useState, useEffect } from 'react';
import { CheckCircle, Clock, XCircle, AlertTriangle } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const authHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem('admin_token') || ''}`,
});

interface Registration {
  id: number;
  fullName: string;
  nik: string;
  nisn: string;
  programType: string;
  schoolName: string;
  parentName: string;
  phoneNumber: string;
  address: string;
  status: string;
  selfPhotoUrl?: string | null;
  ktpPhotoUrl?: string | null;
  supportingDocs?: string | null;
  createdAt: string;
}

const AdminKipPip = () => {
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const fetchRegistrations = async () => {
    try {
      const res = await fetch(`${API_URL}/api/kippip`, { headers: authHeaders() });
      if (!res.ok)
        throw new Error(
          res.status === 401
            ? 'Sesi berakhir — silakan login ulang untuk memuat data.'
            : 'Gagal memuat data pendaftaran.'
        );
      const data = await res.json();
      setRegistrations(data);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat data pendaftaran.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRegistrations();
  }, []);

  const handleUpdateStatus = async (id: number, newStatus: string) => {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/api/kippip/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok)
        throw new Error(
          res.status === 401
            ? 'Sesi berakhir — silakan login ulang.'
            : 'Gagal memperbarui status. Coba lagi.'
        );
      await fetchRegistrations();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memperbarui status.');
    } finally {
      setBusyId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'APPROVED': return <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold flex items-center gap-1 w-max"><CheckCircle size={12}/> Disetujui</span>;
      case 'REJECTED': return <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-bold flex items-center gap-1 w-max"><XCircle size={12}/> Ditolak</span>;
      default: return <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-bold flex items-center gap-1 w-max"><Clock size={12}/> Menunggu</span>;
    }
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Manajemen KIP & PIP</h2>
          <p className="text-gray-500 text-sm mt-1">Kelola data pendaftaran bantuan pendidikan masyarakat.</p>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 mb-4 text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-lg px-3 py-2">
          <AlertTriangle size={14} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 dark:bg-zinc-900/50 text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider">
                <th className="p-4 font-medium">Data Siswa</th>
                <th className="p-4 font-medium">Program / Sekolah</th>
                <th className="p-4 font-medium">Orang Tua & Kontak</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-zinc-700">
              {loading ? (
                <tr><td colSpan={5} className="p-8 text-center text-gray-500">Memuat data...</td></tr>
              ) : registrations.length === 0 ? (
                <tr><td colSpan={5} className="p-8 text-center text-gray-500">Belum ada data pendaftaran.</td></tr>
              ) : (
                registrations.map((reg) => (
                  <tr key={reg.id} className="hover:bg-gray-50 dark:hover:bg-zinc-700/50 transition-colors">
                    <td className="p-4">
                      <div className="font-bold text-gray-800 dark:text-white">{reg.fullName}</div>
                      <div className="text-xs text-gray-500">NIK: {reg.nik}</div>
                      <div className="text-xs text-gray-500">NISN: {reg.nisn}</div>
                      {(reg.selfPhotoUrl || reg.ktpPhotoUrl) && (
                        <div className="flex items-center gap-2 mt-2">
                          {reg.selfPhotoUrl && (
                            <a href={reg.selfPhotoUrl} target="_blank" rel="noreferrer" title="Foto Diri">
                              <img src={reg.selfPhotoUrl} alt="Foto Diri" className="w-10 h-10 rounded-full object-cover border border-gray-200" />
                            </a>
                          )}
                          {reg.ktpPhotoUrl && (
                            <a href={reg.ktpPhotoUrl} target="_blank" rel="noreferrer" title="Foto KTP">
                              <img src={reg.ktpPhotoUrl} alt="Foto KTP" className="w-16 h-10 rounded object-cover border border-gray-200" />
                            </a>
                          )}
                        </div>
                      )}
                      {(() => {
                        if (!reg.supportingDocs) return null;
                        let docs: { url: string; name: string }[] = [];
                        try {
                          const parsed = JSON.parse(reg.supportingDocs);
                          if (Array.isArray(parsed)) docs = parsed;
                        } catch {
                          docs = [];
                        }
                        if (docs.length === 0) return null;
                        return (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {docs.map((d, i) => (
                              <a
                                key={d.url + i}
                                href={d.url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[11px] text-brand-red hover:underline max-w-[140px] truncate"
                                title={d.name}
                              >
                                📎 {d.name}
                              </a>
                            ))}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="p-4">
                      <div className="font-semibold text-brand-red">{reg.programType}</div>
                      <div className="text-sm text-gray-600 dark:text-gray-300">{reg.schoolName}</div>
                    </td>
                    <td className="p-4">
                      <div className="text-sm font-medium text-gray-800 dark:text-gray-200">{reg.parentName}</div>
                      <div className="text-xs text-gray-500">{reg.phoneNumber}</div>
                      <div className="text-xs text-gray-400 mt-1 truncate max-w-[200px]" title={reg.address}>{reg.address}</div>
                    </td>
                    <td className="p-4">
                      {getStatusBadge(reg.status)}
                    </td>
                    <td className="p-4 text-right">
                      {reg.status === 'PENDING' && (
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => handleUpdateStatus(reg.id, 'APPROVED')}
                            disabled={busyId === reg.id}
                            className="p-2 bg-green-50 text-green-600 hover:bg-green-100 disabled:opacity-60 disabled:cursor-not-allowed rounded-md transition"
                            title="Setujui"
                          >
                            <CheckCircle size={16} />
                          </button>
                          <button
                            onClick={() => handleUpdateStatus(reg.id, 'REJECTED')}
                            disabled={busyId === reg.id}
                            className="p-2 bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-60 disabled:cursor-not-allowed rounded-md transition"
                            title="Tolak"
                          >
                            <XCircle size={16} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminKipPip;
