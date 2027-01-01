import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { UserPlus, CheckCircle, ShieldCheck, Search, CreditCard, Upload, X, FileText, Image as ImageIcon } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB per file

interface UploadedDoc {
  url: string;
  name: string;
}

const Gabung = () => {
  const [activeTab, setActiveTab] = useState<'daftar' | 'cek'>('daftar');
  const [formData, setFormData] = useState({
    fullName: '',
    nik: '',
    dob: '',
    address: '',
    phone: '',
    email: '',
    profession: ''
  });

  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [selfPhotoUrl, setSelfPhotoUrl] = useState('');
  const [ktpPhotoUrl, setKtpPhotoUrl] = useState('');
  const [supportingDocs, setSupportingDocs] = useState<UploadedDoc[]>([]);
  const [uploading, setUploading] = useState<'' | 'self' | 'ktp' | 'doc'>('');
  const [checkNik, setCheckNik] = useState('');
  const [checkResult, setCheckResult] = useState<any | null>(null);
  const [checkError, setCheckError] = useState('');
  const [checkLoading, setCheckLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handlePhotoUpload = async (kind: 'self' | 'ktp', file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_FILE_SIZE) {
      setErrorMsg(`Ukuran file ${file.name} melebihi batas 2 MB.`);
      return;
    }
    setErrorMsg('');
    setUploading(kind);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch(`${API_BASE}/api/members/upload/${kind}`, { method: 'POST', body: fd });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || 'Gagal mengunggah foto');
      if (kind === 'self') setSelfPhotoUrl(body.url);
      else setKtpPhotoUrl(body.url);
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal mengunggah foto');
    } finally {
      setUploading('');
    }
  };

  const handleDocUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const oversized = Array.from(files).find((f) => f.size > MAX_FILE_SIZE);
    if (oversized) {
      setErrorMsg(`Ukuran file ${oversized.name} melebihi batas 2 MB.`);
      return;
    }
    setErrorMsg('');
    setUploading('doc');
    try {
      const fd = new FormData();
      Array.from(files).slice(0, 5).forEach((f) => fd.append('files', f));
      const res = await fetch(`${API_BASE}/api/members/upload/doc`, { method: 'POST', body: fd });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || 'Gagal mengunggah dokumen');
      setSupportingDocs((prev) => [...prev, ...(body.files || [])].slice(0, 5));
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal mengunggah dokumen');
    } finally {
      setUploading('');
    }
  };

  const resetForm = () => {
    setFormData({
      fullName: '', nik: '', dob: '', address: '', phone: '', email: '', profession: ''
    });
    setSelfPhotoUrl('');
    setKtpPhotoUrl('');
    setSupportingDocs([]);
    setErrorMsg('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!selfPhotoUrl || !ktpPhotoUrl) {
      setErrorMsg('Foto diri dan foto KTP wajib diunggah terlebih dahulu.');
      return;
    }

    setStatus('loading');

    try {
      const response = await fetch(API_BASE + '/api/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, selfPhotoUrl, ktpPhotoUrl, supportingDocs }),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error || 'Gagal mengirim pendaftaran');
      }

      setStatus('success');
      resetForm();
    } catch (error: any) {
      console.error(error);
      setErrorMsg(error.message || '');
      setStatus('error');
    }
  };

  const handleCheckKta = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckLoading(true);
    setCheckError('');
    setCheckResult(null);

    try {
      const response = await fetch((import.meta.env.VITE_API_URL || 'http://localhost:5000') + `/api/members/check/${checkNik}`);
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Data KTA tidak ditemukan. Pastikan NIK yang Anda masukkan benar atau silakan lakukan pendaftaran terlebih dahulu.');
        }
        throw new Error('Gagal memeriksa KTA. Silakan coba beberapa saat lagi.');
      }
      const data = await response.json();
      setCheckResult(data);
    } catch (err: any) {
      setCheckError(err.message || 'Terjadi kesalahan.');
    } finally {
      setCheckLoading(false);
    }
  };

  return (
    <div className="bg-zinc-50 min-h-screen pb-20">
      <section className="relative h-[30vh] flex items-center justify-center bg-brand-dark text-white overflow-hidden">
        <img
          src="/kegiatan.jpg"
          alt="Kegiatan DPC PDI Perjuangan Banjarnegara"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-brand-dark opacity-65"></div>
        <div className="absolute inset-0 bg-brand-red opacity-20 mix-blend-multiply"></div>
        <div className="relative z-20 text-center px-4 mt-8">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-black mb-2 uppercase tracking-tight"
          >
            Gabung <span className="text-brand-red">PDI Perjuangan</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-gray-300 max-w-xl mx-auto"
          >
            Mari berjuang bersama dalam satu barisan untuk mewujudkan Indonesia yang berdaulat, berdikari, dan berkepribadian.
          </motion.p>
        </div>
      </section>

      <div className="container mx-auto px-4 md:px-8 mt-12 max-w-4xl">
        <div className="bg-white rounded-xl shadow-xl overflow-hidden flex flex-col md:flex-row">
          <div className="bg-brand-red text-white p-8 md:w-1/3 flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 opacity-10 translate-x-1/4 -translate-y-1/4">
              <UserPlus size={200} />
            </div>
            <div className="relative z-10">
              <h2 className="text-2xl font-black mb-4 uppercase">Keuntungan Menjadi Anggota</h2>
              <ul className="space-y-4 text-sm font-medium">
                <li className="flex gap-3"><ShieldCheck className="flex-shrink-0" /> Berkontribusi langsung pada kemajuan daerah dan bangsa.</li>
                <li className="flex gap-3"><ShieldCheck className="flex-shrink-0" /> Mengikuti pendidikan politik & kepemimpinan kader.</li>
                <li className="flex gap-3"><ShieldCheck className="flex-shrink-0" /> Memperluas jaringan dan gotong royong antar simpatisan.</li>
              </ul>
            </div>
            <div className="relative z-10 mt-8 text-sm opacity-80">
              Pastikan Anda memberikan data yang valid untuk verifikasi KTA (Kartu Tanda Anggota).
            </div>
          </div>

          <div className="p-8 md:w-2/3">
            {/* Tabs */}
            <div className="flex border-b mb-6">
              <button 
                type="button"
                onClick={() => { setActiveTab('daftar'); setStatus('idle'); }}
                className={`flex-1 pb-3 font-bold text-center border-b-2 transition-all ${
                  activeTab === 'daftar' 
                    ? 'border-brand-red text-brand-red' 
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                Daftar Anggota Baru
              </button>
              <button 
                type="button"
                onClick={() => { setActiveTab('cek'); setCheckResult(null); setCheckError(''); }}
                className={`flex-1 pb-3 font-bold text-center border-b-2 transition-all ${
                  activeTab === 'cek' 
                    ? 'border-brand-red text-brand-red' 
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                Cek Status KTA / SIJUANG
              </button>
            </div>

            {activeTab === 'daftar' ? (
              status === 'success' ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <CheckCircle size={64} className="text-green-500 mb-4" />
                  <h3 className="text-2xl font-bold text-gray-800 mb-2">Pendaftaran Berhasil!</h3>
                  <p className="text-gray-600 mb-6">Terima kasih telah bergabung. Tim sekretariat kami akan meninjau data Anda dan menghubungi Anda untuk proses selanjutnya.</p>
                  <button onClick={() => setStatus('idle')} className="px-6 py-2 bg-brand-red text-white rounded font-bold hover:bg-red-700">Daftar Lagi</button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <h3 className="text-xl font-bold text-brand-dark mb-4 border-b pb-2">Formulir Anggota Baru</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Nama Lengkap (Sesuai KTP)</label>
                      <input required type="text" name="fullName" value={formData.fullName} onChange={handleChange} className="w-full border-gray-300 rounded p-2.5 bg-gray-50 border focus:border-brand-red focus:ring-0" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase mb-1">NIK</label>
                      <input required type="text" name="nik" value={formData.nik} onChange={handleChange} maxLength={16} className="w-full border-gray-300 rounded p-2.5 bg-gray-50 border focus:border-brand-red focus:ring-0" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Tanggal Lahir</label>
                      <input required type="date" name="dob" value={formData.dob} onChange={handleChange} className="w-full border-gray-300 rounded p-2.5 bg-gray-50 border focus:border-brand-red focus:ring-0" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Pekerjaan/Profesi</label>
                      <input required type="text" name="profession" value={formData.profession} onChange={handleChange} className="w-full border-gray-300 rounded p-2.5 bg-gray-50 border focus:border-brand-red focus:ring-0" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Alamat Domisili</label>
                    <textarea required name="address" value={formData.address} onChange={handleChange} rows={2} className="w-full border-gray-300 rounded p-2.5 bg-gray-50 border focus:border-brand-red focus:ring-0"></textarea>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Nomor HP/WA Aktif</label>
                      <input required type="text" name="phone" value={formData.phone} onChange={handleChange} className="w-full border-gray-300 rounded p-2.5 bg-gray-50 border focus:border-brand-red focus:ring-0" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Email Aktif</label>
                      <input required type="email" name="email" value={formData.email} onChange={handleChange} className="w-full border-gray-300 rounded p-2.5 bg-gray-50 border focus:border-brand-red focus:ring-0" />
                    </div>
                  </div>

                  {/* Upload Foto Diri & Foto KTP (wajib) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                        Foto Diri <span className="text-brand-red">*</span>
                      </label>
                      <input
                        type="file"
                        accept="image/jpeg,image/jpg,image/png,image/webp"
                        className="hidden"
                        id="member-self-photo-input"
                        onChange={(e) => handlePhotoUpload('self', e.target.files?.[0])}
                      />
                      <label
                        htmlFor="member-self-photo-input"
                        className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-md p-4 cursor-pointer hover:border-brand-red transition-colors min-h-[140px] bg-gray-50"
                      >
                        {selfPhotoUrl ? (
                          <img src={selfPhotoUrl} alt="Foto Diri" className="w-24 h-24 object-cover rounded-full" />
                        ) : uploading === 'self' ? (
                          <span className="text-sm text-gray-500">Mengunggah...</span>
                        ) : (
                          <>
                            <Upload size={22} className="text-gray-400 mb-1" />
                            <span className="text-sm text-gray-600 text-center">Klik untuk unggah foto diri (maks 2 MB)</span>
                          </>
                        )}
                      </label>
                      {selfPhotoUrl && (
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-xs text-green-600 flex items-center gap-1">
                            <ImageIcon size={13} /> Foto diri terunggah
                          </span>
                          <button
                            type="button"
                            onClick={() => setSelfPhotoUrl('')}
                            className="text-xs text-red-500 flex items-center gap-1 hover:underline"
                          >
                            <X size={12} /> Hapus
                          </button>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                        Foto KTP <span className="text-brand-red">*</span>
                      </label>
                      <input
                        type="file"
                        accept="image/jpeg,image/jpg,image/png,image/webp"
                        className="hidden"
                        id="member-ktp-photo-input"
                        onChange={(e) => handlePhotoUpload('ktp', e.target.files?.[0])}
                      />
                      <label
                        htmlFor="member-ktp-photo-input"
                        className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-md p-4 cursor-pointer hover:border-brand-red transition-colors min-h-[140px] bg-gray-50"
                      >
                        {ktpPhotoUrl ? (
                          <img src={ktpPhotoUrl} alt="Foto KTP" className="w-full h-24 object-cover rounded" />
                        ) : uploading === 'ktp' ? (
                          <span className="text-sm text-gray-500">Mengunggah...</span>
                        ) : (
                          <>
                            <Upload size={22} className="text-gray-400 mb-1" />
                            <span className="text-sm text-gray-600 text-center">Klik untuk unggah foto KTP (maks 2 MB)</span>
                          </>
                        )}
                      </label>
                      {ktpPhotoUrl && (
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-xs text-green-600 flex items-center gap-1">
                            <ImageIcon size={13} /> Foto KTP terunggah
                          </span>
                          <button
                            type="button"
                            onClick={() => setKtpPhotoUrl('')}
                            className="text-xs text-red-500 flex items-center gap-1 hover:underline"
                          >
                            <X size={12} /> Hapus
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Dokumen Pendukung (opsional) */}
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                      Dokumen Pendukung <span className="text-gray-400 font-normal">(opsional)</span>
                    </label>
                    <p className="text-xs text-gray-500 mb-2">Mis. Kartu Keluarga, KTP keluarga, atau surat rekomendasi. Maks 5 file, masing-masing maks 2 MB (PDF/gambar).</p>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/jpg,image/png,image/webp,application/pdf,.doc,.docx"
                      className="hidden"
                      id="member-supporting-docs-input"
                      onChange={(e) => { handleDocUpload(e.target.files); e.target.value = ''; }}
                    />
                    <label
                      htmlFor="member-supporting-docs-input"
                      className="flex items-center justify-center gap-2 border-2 border-dashed border-gray-300 rounded-md p-3 cursor-pointer hover:border-brand-red transition-colors bg-gray-50"
                    >
                      {uploading === 'doc' ? (
                        <span className="text-sm text-gray-500">Mengunggah...</span>
                      ) : (
                        <>
                          <FileText size={18} className="text-gray-400" />
                          <span className="text-sm text-gray-600">Klik untuk unggah dokumen pendukung</span>
                        </>
                      )}
                    </label>
                    {supportingDocs.length > 0 && (
                      <ul className="mt-3 space-y-2">
                        {supportingDocs.map((doc, idx) => (
                          <li key={doc.url + idx} className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded px-3 py-2">
                            <a href={doc.url} target="_blank" rel="noreferrer" className="text-sm text-brand-red hover:underline truncate max-w-[70%]">
                              {doc.name}
                            </a>
                            <button
                              type="button"
                              onClick={() => setSupportingDocs((prev) => prev.filter((_, i) => i !== idx))}
                              className="text-xs text-red-500 flex items-center gap-1 hover:underline"
                            >
                              <X size={12} /> Hapus
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>


                  {status === 'error' && <p className="text-red-500 text-sm">{errorMsg || 'Gagal mengirim data. Silakan periksa koneksi Anda.'}</p>}

                  <button type="submit" disabled={status === 'loading'} className="w-full bg-brand-dark hover:bg-black text-white font-bold py-3 mt-4 rounded uppercase tracking-widest transition-colors disabled:opacity-50">
                    {status === 'loading' ? 'Mengirim...' : 'Kirim Pendaftaran'}
                  </button>
                </form>
              )
            ) : (
              <form onSubmit={handleCheckKta} className="space-y-5">
                <h3 className="text-xl font-bold text-brand-dark mb-2 flex items-center gap-2">
                  <Search size={20} className="text-brand-red" />
                  Pencarian Anggota
                </h3>
                <p className="text-gray-500 text-sm">
                  Masukkan 16-digit Nomor Induk Kependudukan (NIK) Anda untuk memeriksa status pendaftaran Kartu Tanda Anggota (KTA) Anda.
                </p>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Nomor Induk Kependudukan (NIK)</label>
                  <div className="relative">
                    <input 
                      required 
                      type="text" 
                      value={checkNik} 
                      onChange={(e) => setCheckNik(e.target.value)} 
                      maxLength={16} 
                      placeholder="Masukkan 16 digit NIK" 
                      className="w-full border-gray-300 rounded p-2.5 pl-10 bg-gray-50 border focus:border-brand-red focus:ring-0" 
                    />
                    <CreditCard size={18} className="absolute left-3 top-3.5 text-gray-400" />
                  </div>
                </div>

                <button 
                  type="submit" 
                  disabled={checkLoading} 
                  className="w-full bg-brand-red hover:bg-red-800 text-white font-bold py-3 rounded uppercase tracking-widest transition-colors disabled:opacity-50"
                >
                  {checkLoading ? 'Memeriksa...' : 'Cek Status Keanggotaan'}
                </button>

                {checkError && (
                  <div className="bg-red-50 text-red-700 p-4 rounded border border-red-200 text-sm">
                    {checkError}
                  </div>
                )}

                {checkResult && (
                  <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-6 space-y-4">
                    <h4 className="font-bold text-brand-dark text-lg border-b pb-2">Hasil Pencarian KTA</h4>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-400 block text-xs">Nama Lengkap</span>
                        <span className="font-bold text-gray-800">{checkResult.fullName}</span>
                      </div>
                      <div>
                        <span className="text-gray-400 block text-xs">NIK</span>
                        <span className="font-bold text-gray-800">{checkResult.nik.replace(/.(?=.{4})/g, '*')}</span>
                      </div>
                      <div>
                        <span className="text-gray-400 block text-xs">Tanggal Daftar</span>
                        <span className="font-bold text-gray-800">{new Date(checkResult.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                      </div>
                      <div>
                        <span className="text-gray-400 block text-xs">Status Keanggotaan</span>
                        <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold mt-1 ${
                          checkResult.status === 'APPROVED' 
                            ? 'bg-green-100 text-green-800' 
                            : checkResult.status === 'REJECTED'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {checkResult.status === 'APPROVED' ? 'AKTIF / TERVERIFIKASI' : checkResult.status === 'REJECTED' ? 'DITOLAK' : 'PROSES VERIFIKASI'}
                        </span>
                      </div>
                    </div>

                    {checkResult.status === 'APPROVED' && (
                      <div className="bg-green-50 text-green-800 p-4 rounded border border-green-200 text-xs flex items-center gap-2">
                        <CheckCircle size={18} className="text-green-600 shrink-0" />
                        <span>KTA Anda telah aktif. Silakan hubungi kantor DPC terdekat untuk pengambilan fisik Kartu Tanda Anggota Anda.</span>
                      </div>
                    )}
                  </div>
                )}
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Gabung;
