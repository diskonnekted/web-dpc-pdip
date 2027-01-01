import { useState, useEffect, useMemo } from 'react';
import {
  CheckCircle,
  Clock,
  XCircle,
  AlertTriangle,
  Eye,
  FileSpreadsheet,
  Search,
} from 'lucide-react';
import DetailModal, { DetailRow } from '../../components/DetailModal';
import AdminAttachmentEditor from '../../components/AdminAttachmentEditor';
import { exportToExcel, formatDateTimeId, fileStamp } from '../../lib/excel';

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

interface DocItem {
  url: string;
  name: string;
}

/** Parse kolom `supportingDocs` (JSON array) dengan aman */
const parseDocs = (raw?: string | null): DocItem[] => {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((d) => d && typeof d.url === 'string');
  } catch {
    return [];
  }
};

const STATUS_LABEL: Record<string, string> = {
  APPROVED: 'Disetujui',
  REJECTED: 'Ditolak',
  PENDING: 'Menunggu',
};

/** Apakah baris punya minimal satu lampiran (foto diri / KTP / dokumen)? */
const hasAttachment = (r: Registration) =>
  !!r.selfPhotoUrl || !!r.ktpPhotoUrl || parseDocs(r.supportingDocs).length > 0;

const AdminKipPip = () => {
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [detail, setDetail] = useState<Registration | null>(null);
  const [query, setQuery] = useState('');
  const [busyAttach, setBusyAttach] = useState(false);
  const [attachMsg, setAttachMsg] = useState<string | null>(null);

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
      // Sinkronkan isi modal detail bila terbuka untuk baris yang sama
      setDetail((d) => (d && d.id === id ? { ...d, status: newStatus } : d));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memperbarui status.');
    } finally {
      setBusyId(null);
    }
  };

  /* ---------- Simpan lampiran (foto/dokumen) untuk data lama ---------- */
  const handleSaveAttachments = async (
    id: number,
    patch: {
      selfPhotoUrl?: string | null;
      ktpPhotoUrl?: string | null;
      supportingDocs?: DocItem[];
    }
  ) => {
    setBusyAttach(true);
    setAttachMsg(null);
    try {
      const body: any = {};
      if (patch.selfPhotoUrl !== undefined) body.selfPhotoUrl = patch.selfPhotoUrl;
      if (patch.ktpPhotoUrl !== undefined) body.ktpPhotoUrl = patch.ktpPhotoUrl;
      if (patch.supportingDocs !== undefined) body.supportingDocs = patch.supportingDocs;

      const res = await fetch(`${API_URL}/api/kippip/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify(body),
      });
      if (!res.ok)
        throw new Error(
          res.status === 401
            ? 'Sesi berakhir — silakan login ulang untuk menyimpan lampiran.'
            : 'Gagal menyimpan lampiran. Coba lagi.'
        );
      const updated: Registration = await res.json();
      // Perbarui baris di tabel + isi modal detail
      setRegistrations((rows) => rows.map((r) => (r.id === id ? { ...r, ...updated } : r)));
      setDetail((d) => (d && d.id === id ? { ...d, ...updated } : d));
      setAttachMsg('Lampiran tersimpan.');
    } catch (e) {
      setAttachMsg(e instanceof Error ? e.message : 'Gagal menyimpan lampiran.');
    } finally {
      setBusyAttach(false);
    }
  };

  /* ---------- Pencarian (nama / NIK / NISN / sekolah / program) ---------- */
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return registrations;
    return registrations.filter((r) =>
      [r.fullName, r.nik, r.nisn, r.schoolName, r.programType, r.parentName, r.phoneNumber]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [registrations, query]);

  /* ---------- Export Excel ---------- */
  const handleExport = () => {
    exportToExcel<Registration>({
      fileName: `Data-KIP-PIP-${fileStamp()}`,
      sheetName: 'KIP-PIP',
      columns: [
        { header: 'No', value: (r) => filtered.findIndex((x) => x.id === r.id) + 1 },
        { header: 'Nama Lengkap', value: (r) => r.fullName },
        { header: 'NIK', value: (r) => r.nik },
        { header: 'NISN', value: (r) => r.nisn },
        { header: 'Program', value: (r) => r.programType },
        { header: 'Sekolah', value: (r) => r.schoolName },
        { header: 'Nama Orang Tua', value: (r) => r.parentName },
        { header: 'No. HP', value: (r) => r.phoneNumber },
        { header: 'Alamat', value: (r) => r.address },
        { header: 'Status', value: (r) => STATUS_LABEL[r.status] || r.status },
        { header: 'Tanggal Daftar', value: (r) => formatDateTimeId(r.createdAt) },
        { header: 'Foto Diri', value: (r) => r.selfPhotoUrl || '' },
        { header: 'Foto KTP', value: (r) => r.ktpPhotoUrl || '' },
        { header: 'Dokumen Pendukung', value: (r) => parseDocs(r.supportingDocs).map((d) => d.name).join(', ') },
      ],
      rows: filtered,
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'APPROVED': return <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold flex items-center gap-1 w-max"><CheckCircle size={12} /> Disetujui</span>;
      case 'REJECTED': return <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-bold flex items-center gap-1 w-max"><XCircle size={12} /> Ditolak</span>;
      default: return <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-bold flex items-center gap-1 w-max"><Clock size={12} /> Menunggu</span>;
    }
  };

  const detailDocs = detail ? parseDocs(detail.supportingDocs) : [];

  return (
    <div className="p-8">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Manajemen KIP &amp; PIP</h2>
          <p className="text-gray-500 text-sm mt-1">Kelola data pendaftaran bantuan pendidikan masyarakat.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExport}
            disabled={loading || filtered.length === 0}
            title="Export data ke file Excel (.xlsx)"
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FileSpreadsheet size={16} />
            Export Excel
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 mb-4 text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-lg px-3 py-2">
          <AlertTriangle size={14} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {!loading && registrations.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-3 justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama, NIK, NISN, sekolah…"
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm text-gray-700 dark:text-gray-200 focus:border-brand-red focus:ring-1 focus:ring-brand-red focus:outline-none"
            />
          </div>
          <span className="text-xs text-gray-500">
            {filtered.length} dari {registrations.length} pendaftar
          </span>
        </div>
      )}

      <div className="bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 dark:bg-zinc-900/50 text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider">
                <th className="p-4 font-medium">Data Siswa</th>
                <th className="p-4 font-medium">Program / Sekolah</th>
                <th className="p-4 font-medium">Orang Tua &amp; Kontak</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-zinc-700">
              {loading ? (
                <tr><td colSpan={5} className="p-8 text-center text-gray-500">Memuat data...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={5} className="p-8 text-center text-gray-500">
                  {registrations.length === 0 ? 'Belum ada data pendaftaran.' : 'Tidak ada data yang cocok dengan pencarian.'}
                </td></tr>
              ) : (
                filtered.map((reg) => (
                  <tr key={reg.id} className="hover:bg-gray-50 dark:hover:bg-zinc-700/50 transition-colors">
                    <td className="p-4">
                      <div className="font-bold text-gray-800 dark:text-white">{reg.fullName}</div>
                      <div className="text-xs text-gray-500">NIK: {reg.nik}</div>
                      <div className="text-xs text-gray-500">NISN: {reg.nisn}</div>
                      {hasAttachment(reg) ? (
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
                      ) : (
                        <span
                          title="Data dibuat sebelum fitur unggah foto tersedia. Buka Lihat Detail untuk menambahkan lampiran."
                          className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 dark:bg-zinc-700 text-gray-500 dark:text-gray-400 border border-dashed border-gray-300 dark:border-zinc-600"
                        >
                          Tanpa Lampiran (data lama)
                        </span>
                      )}
                      {(() => {
                        const docs = parseDocs(reg.supportingDocs);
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
                      <div className="text-xs text-gray-400 mt-1">{formatDateTimeId(reg.createdAt)}</div>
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
                      <div className="flex justify-end items-center gap-2">
                        <button
                          onClick={() => setDetail(reg)}
                          title="Lihat Detail"
                          className="p-2 bg-gray-50 dark:bg-zinc-700 text-gray-600 dark:text-gray-300 hover:bg-brand-red/10 hover:text-brand-red rounded-md transition"
                        >
                          <Eye size={16} />
                        </button>
                        {reg.status === 'PENDING' && (
                          <>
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
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ---------- Modal Detail ---------- */}
      <DetailModal
        open={!!detail}
        title={detail?.fullName || ''}
        subtitle={detail ? `${detail.programType} — ${detail.schoolName}` : ''}
        onClose={() => setDetail(null)}
        footer={
          detail ? (
            <>
              <button
                onClick={() => setDetail(null)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-zinc-700 hover:bg-gray-50 dark:hover:bg-zinc-800 transition"
              >
                Tutup
              </button>
              {detail.status === 'PENDING' && (
                <>
                  <button
                    onClick={() => handleUpdateStatus(detail.id, 'REJECTED')}
                    disabled={busyId === detail.id}
                    className="px-4 py-2 rounded-lg text-sm font-semibold bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-60 disabled:cursor-not-allowed transition"
                  >
                    Tolak
                  </button>
                  <button
                    onClick={() => handleUpdateStatus(detail.id, 'APPROVED')}
                    disabled={busyId === detail.id}
                    className="px-4 py-2 rounded-lg text-sm font-semibold bg-green-600 text-white hover:bg-green-700 disabled:opacity-60 disabled:cursor-not-allowed transition"
                  >
                    Setujui
                  </button>
                </>
              )}
            </>
          ) : null
        }
      >
        {detail && (
          <>
            <div className="flex items-center justify-between mb-5">
              {getStatusBadge(detail.status)}
              <span className="text-xs text-gray-400">
                Didaftarkan {formatDateTimeId(detail.createdAt)}
              </span>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
              <DetailRow label="Nama Lengkap" value={detail.fullName} />
              <DetailRow label="Status Pendaftaran" value={STATUS_LABEL[detail.status] || detail.status} />
              <DetailRow label="NIK" value={detail.nik} />
              <DetailRow label="NISN" value={detail.nisn} />
              <DetailRow label="Program" value={detail.programType} />
              <DetailRow label="Sekolah" value={detail.schoolName} />
              <DetailRow label="Nama Orang Tua" value={detail.parentName} />
              <DetailRow label="No. HP" value={detail.phoneNumber} />
              <DetailRow label="Alamat" value={detail.address} full />
              <DetailRow label="Tanggal Daftar" value={formatDateTimeId(detail.createdAt)} />
              <DetailRow label="ID Pendaftaran" value={`#${detail.id}`} />
            </dl>

            <div className="mt-6 flex items-center gap-3">
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                Lampiran
              </span>
              {!hasAttachment(detail) && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 dark:bg-zinc-700 text-gray-500 dark:text-gray-400 border border-dashed border-gray-300 dark:border-zinc-600">
                  Tanpa Lampiran (data lama)
                </span>
              )}
              {attachMsg && (
                <span
                  className={`text-xs ${
                    attachMsg.includes('Gagal') || attachMsg.includes('Sesi')
                      ? 'text-red-600'
                      : 'text-green-600'
                  }`}
                >
                  {attachMsg}
                </span>
              )}
            </div>

            <AdminAttachmentEditor
              folder="kippip"
              selfPhotoUrl={detail.selfPhotoUrl || null}
              ktpPhotoUrl={detail.ktpPhotoUrl || null}
              supportingDocs={detailDocs}
              disabled={busyAttach}
              onChange={(patch) => handleSaveAttachments(detail.id, patch)}
            />
          </>
        )}
      </DetailModal>
    </div>
  );
};

export default AdminKipPip;
